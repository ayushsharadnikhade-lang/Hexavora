import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { VoxelGrid } from '../mc/voxelizer';

interface GuidePanelProps {
  structureCommand: string;
  functionCommand: string;
  clearCommand: string;
  packFilename: string;
  grid: VoxelGrid;
  onExportClick: () => void;
}

function CommandRow({ label, command }: { label: string; command: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(command).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 border-b border-[#1E2832] last:border-b-0">
      <div className="min-w-0">
        <div className="text-xs text-[#8FA2B5] mb-1">{label}</div>
        <code className="block font-mono text-xs sm:text-sm text-[#F1F5F8] break-all">
          {command}
        </code>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy ${label} command`}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#C8D4E0] bg-[#171F27] border border-[#2A3744] rounded-md hover:bg-[#222D38] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-[#3FB984]" aria-hidden="true" />
            Copied
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            Copy
          </>
        )}
      </button>
    </div>
  );
}

export function GuidePanel({
  structureCommand,
  functionCommand,
  clearCommand,
  packFilename,
  grid,
  onExportClick,
}: GuidePanelProps) {
  const exceedsStructureLimit = grid.sizeX > 64 || grid.sizeZ > 64 || grid.sizeY > 256;

  return (
    <main className="flex-1 overflow-y-auto bg-[#0B0F13]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="pb-6 border-b border-[#232E38]">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F1F5F8]">
            How to Use in Minecraft &amp; Crafting and Building
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#97A8B8] leading-relaxed max-w-2xl">
            Every exported <span className="font-mono text-[#E59A38]">.mcpack</span> and{' '}
            <span className="font-mono text-[#E59A38]">.mcaddon</span> works with both{' '}
            <strong className="text-[#F1F5F8]">Minecraft Bedrock (MCPE)</strong> and{' '}
            <strong className="text-[#F1F5F8]">Crafting and Building</strong> — complete with{' '}
            <span className="font-mono text-[#F1F5F8]">.mcstructure</span> files and universal{' '}
            <span className="font-mono text-[#F1F5F8]">.mcfunction</span> scripts.
          </p>
        </div>

        {/* Live commands for current build */}
        <section className="py-7 border-b border-[#232E38]">
          <h2 className="font-display text-lg font-semibold text-[#F1F5F8] mb-1">
            Commands for your current build
          </h2>
          <p className="text-xs text-[#8FA2B5] mb-3 font-mono tabular-nums">
            {packFilename} · {grid.sizeX}×{grid.sizeY}×{grid.sizeZ} blocks ·{' '}
            {grid.blockCount.toLocaleString()} placed
          </p>

          <div className="bg-[#12181E] border border-[#232E38] rounded-lg px-4">
            {exceedsStructureLimit && (
              <CommandRow
                label="Preload far chunks first (wait 3s on mobile MCPE)"
                command={structureCommand.replace(/_tiles$/, '_preload')}
              />
            )}
            <CommandRow
              label={
                exceedsStructureLimit
                  ? 'Load all structure tiles (instant, recommended)'
                  : 'Instant structure load (recommended)'
              }
              command={structureCommand}
            />
            <CommandRow
              label="Alternative RLE script placement"
              command={functionCommand}
            />
            <CommandRow label="Clear structure area" command={clearCommand} />
          </div>
        </section>

        {/* Step-by-step installation */}
        <section className="py-7 space-y-6 border-b border-[#232E38]">
          <h2 className="font-display text-lg font-semibold text-[#F1F5F8]">
            Installation steps
          </h2>

          <div className="grid gap-6">
            <div>
              <h3 className="text-sm font-semibold text-[#F1F5F8]">
                01. Remove old duplicates &amp; import the .mcpack
              </h3>
              <p className="mt-1 text-sm text-[#97A8B8] leading-relaxed">
                If you previously imported an older version of this pack, delete it in{' '}
                <strong className="text-[#F1F5F8]">Settings → Storage → Behavior Packs</strong> first. Then tap or double-click
                the downloaded <span className="font-mono text-[#E59A38]">.mcpack</span> (or{' '}
                <span className="font-mono text-[#E59A38]">.mcaddon</span> for new paintings) and
                choose <strong className="text-[#F1F5F8]">Minecraft</strong> or{' '}
                <strong className="text-[#F1F5F8]">Crafting and Building</strong>.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#F1F5F8]">
                02. Activate the Pack on your world
              </h3>
              <p className="mt-1 text-sm text-[#97A8B8] leading-relaxed">
                Open your world settings (pencil icon). Turn on <strong className="text-[#F1F5F8]">Activate Cheats</strong>{' '}
                under Game settings, then open <strong className="text-[#F1F5F8]">Behavior Packs → My Packs</strong>, select
                your pack, and tap <strong className="text-[#F1F5F8]">Activate</strong>. (For new
                custom paintings, activate both the Behavior Pack and Resource Pack.)
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#F1F5F8]">
                03. Load into your world and run the command
              </h3>
              <p className="mt-1 text-sm text-[#97A8B8] leading-relaxed">
                Stand on flat ground (below <strong className="text-[#F1F5F8]">Y=150</strong> for tall statues) and paste the
                recommended command in chat. In <strong className="text-[#F1F5F8]">Crafting and Building</strong>, if{' '}
                <span className="font-mono text-[#F1F5F8]">/structure load</span> doesn&apos;t work on your
                app build, run the <strong className="text-[#F1F5F8]">RLE script</strong> command (<span className="font-mono text-[#E59A38]">{functionCommand}</span>) instead.
              </p>
            </div>
          </div>
        </section>

        {/* Crafting & Building manual tip */}
        <section className="py-7 border-b border-[#232E38] space-y-2">
          <h2 className="font-display text-base font-semibold text-[#F1F5F8]">
            Manual install tip for Crafting and Building (Android)
          </h2>
          <p className="text-sm text-[#97A8B8] leading-relaxed">
            If Android doesn&apos;t show <strong className="text-[#F1F5F8]">Crafting and Building</strong> when you tap a{' '}
            <span className="font-mono text-[#E59A38]">.mcpack</span> or{' '}
            <span className="font-mono text-[#E59A38]">.mcaddon</span> file, rename the file ending from{' '}
            <span className="font-mono text-[#F1F5F8]">.mcpack</span> /{' '}
            <span className="font-mono text-[#F1F5F8]">.mcaddon</span> to{' '}
            <span className="font-mono text-[#F1F5F8]">.zip</span>, extract it, and copy the folder into your game&apos;s{' '}
            <span className="font-mono text-[#F1F5F8]">behavior_packs/</span> (and{' '}
            <span className="font-mono text-[#F1F5F8]">resource_packs/</span> for painting add-ons).
          </p>
        </section>

        {/* Compatibility note */}
        <section className="py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="max-w-lg">
            <h2 className="font-display text-base font-semibold text-[#F1F5F8]">
              Compatibility notes
            </h2>
            <p className="mt-1 text-sm text-[#97A8B8] leading-relaxed">
              The default <strong className="text-[#F1F5F8]">Minecraft + Crafting &amp; Building</strong> profile uses{' '}
              <span className="font-mono text-[#F1F5F8]">min_engine_version 1.20.0</span>, universal block IDs (
              <span className="font-mono text-[#F1F5F8]">nether_brick</span>,{' '}
              <span className="font-mono text-[#F1F5F8]">hardened_clay</span>,{' '}
              <span className="font-mono text-[#F1F5F8]">lit_pumpkin</span>,{' '}
              <span className="font-mono text-[#F1F5F8]">end_rod</span>), and safe NBT versioning so packs load in both games.
            </p>
          </div>
          <button
            type="button"
            onClick={onExportClick}
            className="px-5 py-2.5 text-sm font-semibold text-[#141008] bg-[#E59A38] rounded-lg hover:bg-[#F2AD4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Export .mcpack
          </button>
        </section>
      </div>
    </main>
  );
}
