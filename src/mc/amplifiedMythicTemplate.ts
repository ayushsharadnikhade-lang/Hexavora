import JSZip from 'jszip';
import type { GameCompatMode } from './compat';
import { getCompatProfile } from './compat';
import {
  buildChakraMcAddon,
  DEFAULT_CHAKRA_CONFIG,
  type ChakraAssets,
} from './chakraSystem';
import {
  createDefaultLootTableResolver,
  generateDifficultyLootTables,
} from './autoDungeon';
import {
  DIFFICULTY_PROFILES,
  generateCustomWorld,
  type CustomWorldConfig,
  type WorldDifficulty,
  type WorldSize,
} from './customWorlds';
import { sanitizeSlug } from './mcfunction';
import { encodeMcStructure } from './nbt';
import type { MythicDungeonId, MythicLevel } from './mythicDungeons';
import { buildWholeWorldPack } from './wholeWorldPack';

export interface AmplifiedQuadrantSpec {
  dungeonId: MythicDungeonId;
  label: string;
  compass: 'NW' | 'NE' | 'SW' | 'SE';
  biomeLabel: string;
  bossName: string;
  bossEntityId: string;
  accentHex: string;
  /** Structure load origin offset relative to spawn hub (0, 0, 0) — spaced to prevent overlap. */
  placeOffset: [number, number, number];
  /** Teleport landing spot right outside the grand entrance of each dungeon. */
  tpOffset: [number, number, number];
  placeFunction: string;
  enterFunction: string;
  tpFunction: string;
  spawnBossFunction: string;
}

/**
 * Four directional amplified quadrants cradling the central emerald valley spawn hub.
 * Each Mythic Dungeon is ~62x62 blocks wide, so placing them at ±42..±104 leaves a wide
 * safe central basin (~84 blocks across) with zero arena collisions.
 */
export const AMPLIFIED_MYTHIC_QUADRANTS: readonly AmplifiedQuadrantSpec[] = [
  {
    dungeonId: 'shaiva',
    label: 'Shaiva Dungeon',
    compass: 'NW',
    biomeLabel: 'Glacial Peaks',
    bossName: 'Mahadev',
    bossEntityId: 'bs:mahadev',
    accentHex: '#38BDF8',
    placeOffset: [-104, 0, -104],
    tpOffset: [-73, 3, -110],
    placeFunction: 'bs_chakra/place_shaiva',
    enterFunction: 'bs_chakra/enter_shaiva',
    tpFunction: 'bs_amplified/tp_shaiva',
    spawnBossFunction: 'bs_chakra/spawn_mahadev',
  },
  {
    dungeonId: 'vaishnava',
    label: 'Vaishnava Dungeon',
    compass: 'NE',
    biomeLabel: 'Solar Ridge',
    bossName: 'Lord Vishnu',
    bossEntityId: 'bs:vishnu_guardian',
    accentHex: '#FBBF24',
    placeOffset: [42, 0, -104],
    tpOffset: [73, 3, -110],
    placeFunction: 'bs_chakra/place_vaishnava',
    enterFunction: 'bs_chakra/enter_vaishnava',
    tpFunction: 'bs_amplified/tp_vaishnava',
    spawnBossFunction: 'bs_chakra/spawn_vishnu',
  },
  {
    dungeonId: 'asura',
    label: 'Asura Dungeon',
    compass: 'SW',
    biomeLabel: 'Volcanic Caldera',
    bossName: 'Raktabija',
    bossEntityId: 'bs:raktabija',
    accentHex: '#F87171',
    placeOffset: [-104, 0, 42],
    tpOffset: [-73, 3, 36],
    placeFunction: 'bs_chakra/place_asura',
    enterFunction: 'bs_chakra/enter_asura',
    tpFunction: 'bs_amplified/tp_asura',
    spawnBossFunction: 'bs_chakra/spawn_raktabija',
  },
  {
    dungeonId: 'ancient',
    label: 'Ancient Dungeon',
    compass: 'SE',
    biomeLabel: 'Obsidian Lagoon',
    bossName: 'Kaliya Naag',
    bossEntityId: 'bs:kaliya_naag',
    accentHex: '#C084FC',
    placeOffset: [42, 0, 42],
    tpOffset: [73, 3, 36],
    placeFunction: 'bs_chakra/place_ancient',
    enterFunction: 'bs_chakra/enter_ancient',
    tpFunction: 'bs_amplified/tp_ancient',
    spawnBossFunction: 'bs_chakra/spawn_kaliya',
  },
];

export interface AmplifiedTemplateOptions {
  packName?: string;
  difficulty: WorldDifficulty;
  seed: number;
  size: WorldSize;
  relief: number;
  waterLevel: number;
  mythicLevel: MythicLevel;
  includeNormalDungeons: boolean;
  includeInfiniteWorldGen: boolean;
  includeTrees: boolean;
  includeStructures: boolean;
  includeWaterfalls: boolean;
  includeLoot: boolean;
  compat: GameCompatMode;
}

export interface BuiltAmplifiedTemplateAddon {
  filename: string;
  bytes: Uint8Array;
  blob: Blob;
  mythicDungeonCount: number;
  normalFeatureCount: number;
  bossCount: number;
  lootTableCount: number;
  regionStructurePath: string;
  commands: { key: string; label: string; cmd: string }[];
  functions: string[];
  quadrants: readonly AmplifiedQuadrantSpec[];
}

/**
 * Bundles the custom Amplified Mythic Realm template, normal dungeons/watchtowers,
 * native infinite Bedrock world-gen feature rules, ALL 4 real Mythic Dungeon arenas
 * (.mcstructure + 30 loot tables), and ALL 4 overhauled Mythic Bosses (Kaliya Naag,
 * Raktabija + Echo, Mahadev + Mahavira Sword, Lord Vishnu + Suryaputra Armour + Hindi
 * voice clips) into ONE ready-to-import Bedrock `.mcaddon`.
 *
 * Uses honest native Bedrock `.mcaddon` + `.mcstructure` + `feature_rules` packaging
 * (never emits fake/corrupt binary LevelDB `level.dat` world folders).
 */
export async function buildAmplifiedMythicTemplateAddon(
  options: AmplifiedTemplateOptions,
  assets: ChakraAssets
): Promise<BuiltAmplifiedTemplateAddon> {
  const profile = getCompatProfile(options.compat);
  const diff = DIFFICULTY_PROFILES[options.difficulty] ?? DIFFICULTY_PROFILES.hard;
  const packName = (options.packName?.trim() || `Amplified Mythic Template (${diff.label})`).slice(
    0,
    64
  );
  const slug = sanitizeSlug(packName, 'amplified_mythic_template');

  // 1. Build the unified Mythic Boss & 4-Dungeon base .mcaddon (zero duplicated boss/item/script code!)
  const chakraBase = await buildChakraMcAddon(
    {
      ...DEFAULT_CHAKRA_CONFIG,
      packName,
      compat: options.compat,
      includeMythicDungeons: true,
      dungeonStructureLevel: options.mythicLevel,
      enableBossHook: true,
      enableCrafting: true,
    },
    assets
  );

  // 2. Generate the sculpted Amplified Mythic Realm region preview structure
  const worldConfig: CustomWorldConfig = {
    templateId: 'amplified_mythic',
    difficulty: options.difficulty,
    seed: options.seed,
    size: options.size,
    relief: options.relief,
    waterLevel: options.waterLevel,
    includeTrees: options.includeTrees,
    includeStructures: options.includeStructures,
    includeDungeons: options.includeNormalDungeons,
    includeWaterfalls: options.includeWaterfalls,
    includeLoot: options.includeLoot,
  };
  const amplifiedWorld = generateCustomWorld(worldConfig);
  const regionStructBytes = encodeMcStructure(amplifiedWorld.grid, {
    blockVersion: profile.structureBlockVersion,
    blockLootTable: options.includeLoot
      ? (x, y, z, blockId) => {
          const nearDungeon = amplifiedWorld.summary.pointsOfInterest.some(
            (p) => p.kind === 'dungeon' && Math.hypot(x - p.x, z - p.z) <= 10 && Math.abs(y - p.y) <= 6
          );
          const tier = blockId === 'minecraft:barrel' ? 'supply' : nearDungeon ? 'dungeon' : 'supply';
          return createDefaultLootTableResolver(options.difficulty, tier)(x, y, z, blockId);
        }
      : undefined,
  });

  // 3. Load the base .mcaddon ZIP and merge Amplified template region, feature rules & setup functions
  const zip = await JSZip.loadAsync(chakraBase.bytes);
  const regionStructurePath = 'behavior_pack/structures/bs_amplified/region.mcstructure';
  zip.file(regionStructurePath, regionStructBytes);

  // Bundle difficulty loot tables for normal dungeons/watchtowers inside the amplified template
  let extraLootTables = 0;
  if (options.includeLoot) {
    const normalLoot = generateDifficultyLootTables(options.difficulty);
    for (const lt of normalLoot) {
      zip.file(`behavior_pack/${lt.path}`, lt.content);
      extraLootTables++;
    }
  }

  // Optional: Merge native Bedrock infinite world-gen features ONLY for normal dungeons,
  // watchtowers, trees, structures & sky islands. The 4 Mythic Dungeons MUST NOT have
  // chunk-based feature_rules because Bedrock repeats feature_rules across the infinite world.
  let normalFeatureCount = 0;
  if (options.includeInfiniteWorldGen) {
    const ww = await buildWholeWorldPack(
      {
        templateId: 'amplified_mythic',
        difficulty: options.difficulty,
        seed: options.seed,
        allBiomes: true,
        rarity: 'balanced',
        includeTrees: options.includeTrees,
        includeStructures: options.includeStructures,
        includeDungeons: options.includeNormalDungeons,
        includeSkyIslands: true,
        includeLoot: options.includeLoot,
      },
      options.compat
    );
    const wwZip = await JSZip.loadAsync(ww.bytes);
    for (const entryName of Object.keys(wwZip.files)) {
      const file = wwZip.files[entryName];
      if (file.dir) continue;
      if (
        entryName.startsWith('structures/bwg/') ||
        entryName.startsWith('features/') ||
        entryName.startsWith('feature_rules/')
      ) {
        const bytes = await file.async('uint8array');
        zip.file(`behavior_pack/${entryName}`, bytes);
        if (entryName.startsWith('feature_rules/')) normalFeatureCount++;
      }
    }
  }

  // 4. Write unified bs_amplified/*.mcfunction commands
  const halfSize = Math.round(options.size / 2);
  const setupLines = [
    `# ${packName} — Unified Amplified Mythic Template Setup`,
    `difficulty ${diff.mcDifficulty}`,
    'gamerule keepinventory true',
    'gamerule sendcommandfeedback true',
    ...diff.starterKit,
    'function bs_chakra/give_orbs',
    `tellraw @s {"rawtext":[{"text":"§6§l[Amplified Mythic Template] §r§e${diff.label} · Lv.${options.mythicLevel} Mythic Dungeons §7(Seed ${options.seed})"}]}`,
    'tellraw @s {"rawtext":[{"text":"§7Step 1: Choose language -> §b/function bs_chakra/choose_lang"}]}',
    'tellraw @s {"rawtext":[{"text":"§7Step 2: Build center hub -> §a/function bs_amplified/place_region"}]}',
    'tellraw @s {"rawtext":[{"text":"§7Step 3: Place ALL 4 Mythic Dungeons -> §e/function bs_amplified/place_all_dungeons"}]}',
    'tellraw @s {"rawtext":[{"text":"§7Step 4: Order: 7 Chakras -> Ancient (Kaliya) -> Asura (Raktabija) -> Shaiva (Mahadev) -> Vaishnava (Vishnu)"}]}',
  ];

  const placeAllLines = [
    '# Places ALL 4 full-scale Mythic Dungeon arenas ONCE per world in NW/NE/SW/SE quadrants',
    '# Persistent world-level guard (bs_mythic_once) prevents duplicate Mythic Dungeons across the world.',
    'scoreboard objectives add bs_mythic_once dummy',
    ...AMPLIFIED_MYTHIC_QUADRANTS.flatMap((q) => [
      `# ${q.compass} — ${q.label} (${q.biomeLabel}) · Boss: ${q.bossName}`,
      `scoreboard players add #${q.dungeonId} bs_mythic_once 0`,
      `execute if score #${q.dungeonId} bs_mythic_once matches 1.. run tellraw @s {"rawtext":[{"text":"§e[Amplified Template] §f${q.label} (${q.bossName}) is already placed once in this world — skipped."}]}`,
      `execute if score #${q.dungeonId} bs_mythic_once matches 0 run structure load bs_mythic:${q.dungeonId} ~${q.placeOffset[0]} ~${q.placeOffset[1]} ~${q.placeOffset[2]} 0_degrees none true true`,
      `execute if score #${q.dungeonId} bs_mythic_once matches 0 run tellraw @s {"rawtext":[{"text":"§a[Amplified Template] §fPlaced ${q.compass} ${q.label} (${q.bossName}): §b/function ${q.tpFunction} §7| Enter: /function ${q.enterFunction}"}]}`,
      `execute if score #${q.dungeonId} bs_mythic_once matches 0 run scoreboard players set #${q.dungeonId} bs_mythic_once 1`,
    ]),
  ];

  const placeRegionLines = [
    `# Loads sculpted ${options.size}x${options.size} Amplified Mythic Realm hub centered around the player`,
    `structure load bs_amplified:region ~-${halfSize} ~-1 ~-${halfSize} 0_degrees none true true`,
    `tellraw @s {"rawtext":[{"text":"§a[Amplified Template] §fLoaded ${options.size}x${options.size} quad-biome hub! Next: §e/function bs_amplified/place_all_dungeons"}]}`,
  ];

  const spawnAllBossesLines = [
    '# Creative/Test showcase helper — spawns all 4 Mythic Bosses sequentially in front of you',
    '# In survival progression, bosses unlock automatically after completing Level 10 in each dungeon.',
    'tellraw @s {"rawtext":[{"text":"§d[Showcase] §fSpawning Kaliya Naag, Raktabija, Mahadev & Lord Vishnu..."}]}',
    'scriptevent bs_chakra:spawn_kaliya',
    'scriptevent bs_chakra:spawn_raktabija',
    'scriptevent bs_chakra:spawn_mahadev',
    'scriptevent bs_chakra:spawn_vishnu',
  ];

  const addedFunctions: string[] = [
    'bs_amplified/setup',
    'bs_amplified/place_region',
    'bs_amplified/place_all_dungeons',
    'bs_amplified/spawn_all_bosses',
  ];

  zip.file('behavior_pack/functions/bs_amplified/setup.mcfunction', `${setupLines.join('\n')}\n`);
  zip.file(
    'behavior_pack/functions/bs_amplified/place_region.mcfunction',
    `${placeRegionLines.join('\n')}\n`
  );
  zip.file(
    'behavior_pack/functions/bs_amplified/place_all_dungeons.mcfunction',
    `${placeAllLines.join('\n')}\n`
  );
  zip.file(
    'behavior_pack/functions/bs_amplified/spawn_all_bosses.mcfunction',
    `${spawnAllBossesLines.join('\n')}\n`
  );

  for (const q of AMPLIFIED_MYTHIC_QUADRANTS) {
    const tpLines = [
      `tp @s ~${q.tpOffset[0]} ~${q.tpOffset[1]} ~${q.tpOffset[2]}`,
      `tellraw @s {"rawtext":[{"text":"§e[${q.compass} · ${q.label}] §f${q.biomeLabel} — Boss: §6${q.bossName} §7(Gate: /function ${q.enterFunction})"}]}`,
    ];
    zip.file(`behavior_pack/functions/${q.tpFunction}.mcfunction`, `${tpLines.join('\n')}\n`);
    addedFunctions.push(q.tpFunction);
  }

  // 5. Write amplified manifest & clear player setup guide
  const manifest = {
    format: 'blocksmith_amplified_mythic_template',
    version: '1.0.0',
    packName,
    difficulty: options.difficulty,
    seed: options.seed,
    regionSize: options.size,
    mythicLevel: options.mythicLevel,
    includeNormalDungeons: options.includeNormalDungeons,
    includeInfiniteWorldGen: options.includeInfiniteWorldGen,
    mythicWorldSpawnPolicy: 'once_per_world',
    normalDungeonWorldSpawnPolicy: 'multiple_natural_spawns',
    normalFeatureRuleCount: normalFeatureCount,
    regionStructurePath,
    quadrants: AMPLIFIED_MYTHIC_QUADRANTS,
    bossCount: 4,
    lootTableCount: chakraBase.lootTableCount + extraLootTables,
    setupCommands: [
      '/function bs_amplified/setup',
      '/function bs_amplified/place_region',
      '/function bs_amplified/place_all_dungeons',
    ],
  };
  zip.file(
    'behavior_pack/data/amplified_mythic_template.json',
    JSON.stringify(manifest, null, 2)
  );

  zip.file(
    'AMPLIFIED_TEMPLATE_GUIDE.txt',
    [
      `${packName} — Custom Amplified Mythic World Template (.mcaddon)`,
      '========================================================================',
      `Compatibility: ${profile.label} (min_engine_version ${profile.minEngineVersion.join('.')})`,
      `Difficulty: ${diff.label} | Mythic Dungeon Tier: Lv.${options.mythicLevel} | Seed Note: ${options.seed}`,
      `Bundled: 4 Unique Mythic Dungeons (ONCE per world) + 4 Overhauled Bosses + Amplified Hub (${options.size}x${options.size}) + ${normalFeatureCount} Normal World-Gen Rules`,
      '',
      'WORLD SPAWNING RULE:',
      '  - Mythic Dungeons (Ancient, Asura, Shaiva, Vaishnava): ONCE per world only!',
      '    Protected by the persistent bs_mythic_once scoreboard guard so running setup again will NOT duplicate them.',
      '  - Normal Dungeons, Watchtowers, Trees & Sky Islands: Spawn naturally MULTIPLE times across the world via feature_rules.',
      '',
      'IMPORTANT: Create a NEW Minecraft Bedrock world (Amplified / Cliffs-style seed recommended),',
      'enable BOTH Behavior Pack and Resource Pack, and turn Cheats ON to run setup commands.',
      '',
      'QUICK START (3 COMMANDS):',
      '  1. /function bs_amplified/setup               (Difficulty, starter kit, 7 Chakra Orbs & guide)',
      '  2. /function bs_amplified/place_region        (Sculpted quad-biome amplified hub)',
      '  3. /function bs_amplified/place_all_dungeons  (All 4 unique Mythic Dungeons ONCE in NW/NE/SW/SE)',
      '',
      'FOUR MYTHIC QUADRANTS & BOSSES:',
      ...AMPLIFIED_MYTHIC_QUADRANTS.map(
        (q) =>
          `  ${q.compass}  ${q.label.padEnd(18)} (${q.biomeLabel.padEnd(16)}) -> Boss: ${q.bossName.padEnd(12)} | /function ${q.tpFunction} | /function ${q.enterFunction}`
      ),
      '',
      'PROGRESSION ORDER:',
      '  7 Chakras -> Ancient (Kaliya Naag) -> Asura (Raktabija) -> Shaiva (Mahadev + Mahavira Sword)',
      '           -> Vaishnava (Lord Vishnu + Hindi Voices + Suryaputra Armour)',
      '  In every dungeon, the Main Boss spawns after completing Level 10 (/function bs_chakra/complete_level_<id>).',
      '  Creative/Test helper: /function bs_amplified/spawn_all_bosses',
      '',
      'NOTE: This package uses native Bedrock .mcaddon + .mcstructure + feature_rules (zero corrupt LevelDB world files).',
    ].join('\n')
  );

  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });

  return {
    filename: `${slug}.mcaddon`,
    bytes,
    blob,
    mythicDungeonCount: AMPLIFIED_MYTHIC_QUADRANTS.length,
    normalFeatureCount,
    bossCount: 4,
    lootTableCount: chakraBase.lootTableCount + extraLootTables,
    regionStructurePath,
    quadrants: AMPLIFIED_MYTHIC_QUADRANTS,
    functions: [...chakraBase.functions, ...addedFunctions],
    commands: [
      { key: 'setup', label: '1. Setup difficulty & Chakra kit', cmd: '/function bs_amplified/setup' },
      { key: 'region', label: '2. Load amplified hub terrain', cmd: '/function bs_amplified/place_region' },
      { key: 'all', label: '3. Place all 4 Mythic Dungeons', cmd: '/function bs_amplified/place_all_dungeons' },
      { key: 'lang', label: '4. Choose English / Hindi', cmd: '/function bs_chakra/choose_lang' },
    ],
  };
}
