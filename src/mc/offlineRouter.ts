import type { AiBuilderAction, SceneSummaryPayload } from './aiTools';
import { PREFAB_BY_ID, type MaterialThemeId, type PrefabId } from './prefabs';
import { CURATED_STYLES, inspectSceneBalance, matchCuratedStyle } from './styleLibrary';

export interface OfflineRouteResult {
  handled: boolean;
  confidence: number;
  reply: string;
  actions: AiBuilderAction[];
  reason: string;
}

const PREFAB_SYNONYMS: { id: PrefabId; patterns: RegExp[] }[] = [
  {
    id: 'hex_base',
    patterns: [
      /\bhex(?:agonal)?\s*base\b/,
      /\bhex\s*island\b/,
      /\bhex\s*platform\b/,
      /\bisland\s*platform\b/,
      /\bfloating\s*platform\b/,
    ],
  },
  {
    id: 'enchant_tower',
    patterns: [
      /\benchant(?:ing|ment)?\s*(?:tower|spire|room)?\b/,
      /\barcane\s*tower\b/,
      /\bwizard\s*tower\b/,
      /\bmagic\s*tower\b/,
      /\benchanter\b/,
      /\bspire\b/,
    ],
  },
  {
    id: 'watchtower',
    patterns: [
      /\bwatch\s*towers?\b/,
      /\bguard\s*towers?\b/,
      /\bguard\s*posts?\b/,
      /\bgate\s*house\b/,
      /\bturrets?\b/,
      /\btowers?\b/,
    ],
  },
  {
    id: 'portal_shrine',
    patterns: [
      /\bnether\s*(?:portal|gate)s?\b/,
      /\bportal\s*shrines?\b/,
      /\bportal\s*gates?\b/,
      /\bshrines?\b/,
      /\bportals?\b/,
    ],
  },
  {
    id: 'storage_vault',
    patterns: [
      /\bstorage\s*vaults?\b/,
      /\bchest\s*rooms?\b/,
      /\bloot\s*rooms?\b/,
      /\btreasury\b/,
      /\barmory\b/,
      /\bwarehouse\b/,
      /\bstorage\s*(?:hall|room)?\b/,
      /\bvaults?\b/,
    ],
  },
  { id: 'wall_segment', patterns: [/\bcastle\s*walls?\b/, /\bdefense\s*walls?\b/, /\bwalls?\b/] },
  {
    id: 'arch_bridge',
    patterns: [/\barch\s*bridges?\b/, /\bdock\s*bridges?\b/, /\bwalkways?\b/, /\bbridges?\b/],
  },
  {
    id: 'pine_tree',
    patterns: [/\bpine\s*trees?\b/, /\bspruce\s*trees?\b/, /\bevergreens?\b/, /\btrees?\b/],
  },
  { id: 'fountain', patterns: [/\bcourtyard\s*wells?\b/, /\bfountains?\b/, /\bwells?\b/] },
  {
    id: 'forge',
    patterns: [
      /\bforges?\b/,
      /\bsmithy\b/,
      /\bblacksmith\b/,
      /\bsmelter\b/,
      /\banvil\s*room\b/,
      /\bfoundry\b/,
    ],
  },
  {
    id: 'house',
    patterns: [
      /\bcozy\s*houses?\b/,
      /\bstarter\s*houses?\b/,
      /\bhouses?\b/,
      /\bcottages?\b/,
      /\bcabins?\b/,
      /\bhomes?\b/,
    ],
  },
];

const THEME_SYNONYMS: { id: MaterialThemeId; label: string; pattern: RegExp }[] = [
  { id: 'deepslate', label: 'Deepslate', pattern: /\b(?:deep\s*slate|dark\s*stone|obsidian|gothic)\b/ },
  { id: 'sandstone', label: 'Sandstone', pattern: /\b(?:sand\s*stone|desert|egypt(?:ian)?|pharaoh|sand)\b/ },
  { id: 'prismarine', label: 'Prismarine', pattern: /\b(?:prismarine|ocean|atlantis|aqua|sea|coral)\b/ },
  { id: 'nether', label: 'Nether', pattern: /\b(?:nether|hell|crimson|lava|volcan(?:o|ic)|blackstone)\b/ },
  { id: 'spruce', label: 'Nordic Spruce', pattern: /\b(?:spruce|nordic|viking|log\s*cabin|timber|wood(?:en)?)\b/ },
  { id: 'stone', label: 'Castle Stone', pattern: /\b(?:castle\s*stone|cobble(?:stone)?|classic\s*stone|medieval)\b/ },
  { id: 'default', label: 'Default', pattern: /\b(?:default|original|reset\s*theme)\b/ },
];

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
};

// Signals that the user wants online research, creative invention, open-ended advice, or chat -> Cloud Architect
const RESEARCH_OR_CREATIVE_SIGNALS =
  /\b(scan|research|search|online|internet|players?|reddit|planet\s*minecraft|youtube|invent|imagine|custom|aesthetic|beautiful|coolest|epic|vibe|mood|ideas?|suggest|recommend|explain|why|how|should|compare|improve|make\s+it\s+feel|survive|survival\s+base|lore|story|inspired\s+by|hello|hi|hey|thanks?)\b/i;

function detectTheme(text: string): { id: MaterialThemeId; label: string } | undefined {
  for (const t of THEME_SYNONYMS) {
    if (t.pattern.test(text)) return { id: t.id, label: t.label };
  }
  return undefined;
}

function parseLeadingCount(segment: string): number {
  const numMatch = segment.match(/([1-8])\s*(?:x|×)?\s*(?:[a-z]+\s*){0,2}$/);
  if (numMatch) return Number(numMatch[1]);
  const wordMatch = segment.match(/\b(one|two|three|four|five|six|an|a)\b\s*(?:[a-z]+\s*){0,2}$/);
  if (wordMatch) return NUMBER_WORDS[wordMatch[1]] ?? 1;
  return 1;
}

function findMentionedPrefab(text: string): PrefabId | undefined {
  for (const p of PREFAB_SYNONYMS) {
    if (p.patterns.some((re) => re.test(text))) return p.id;
  }
  return undefined;
}

/**
 * Evaluates a single atomic command clause into offline builder actions.
 */
function routeSingleClause(
  rawClause: string,
  rawCaseClause: string,
  scene?: SceneSummaryPayload | null
): OfflineRouteResult {
  const text = rawClause.trim().toLowerCase();
  if (!text) {
    return { handled: false, confidence: 0, reply: '', actions: [], reason: 'empty' };
  }

  const actions: AiBuilderAction[] = [];
  const notes: string[] = [];
  const detectedTheme = detectTheme(text);
  const isCreativeOrResearch = RESEARCH_OR_CREATIVE_SIGNALS.test(text);
  const hasQuestionMark = text.includes('?');

  // 1. Direct history commands
  if (/^(?:undo|revert|go\s*back|oops)\b/.test(text)) {
    return {
      handled: true,
      confidence: 0.98,
      reply: 'Reverted your last change.',
      actions: [{ type: 'undo' }],
      reason: 'undo',
    };
  }
  if (/^(?:redo)\b/.test(text)) {
    return {
      handled: true,
      confidence: 0.98,
      reply: 'Re-applied your undone change.',
      actions: [{ type: 'redo' }],
      reason: 'redo',
    };
  }

  // 2. Built-in trained style catalog & offline build inspection
  if (/\b(?:list|show|what)\s*(?:are\s*(?:the\s*)?)?(?:styles?|blueprints?|themes?)\b/.test(text)) {
    const styleList = CURATED_STYLES.map((s) => `${s.name} (${s.primaryTheme}/${s.accentTheme})`).join(', ');
    return {
      handled: true,
      confidence: 0.92,
      reply: `Built-in player-inspired styles: ${styleList}. Say "build a dark citadel" or ask Cloud Architect to scan fresh player builds online!`,
      actions: [],
      reason: 'list_styles',
    };
  }

  if (/\b(?:check|inspect|audit|review)\s*(?:my\s*)?(?:base|build|scene|layout)\b/.test(text)) {
    const inspection = inspectSceneBalance(scene);
    return {
      handled: true,
      confidence: 0.88,
      reply: inspection.summary,
      actions: [],
      reason: 'inspect_base',
    };
  }

  // 3. Online research / open-ended creative requests ALWAYS hand off to Cloud Architect in Auto mode
  if (hasQuestionMark || (isCreativeOrResearch && !/\b(?:add|place|spawn|put|rotate|move|delete|remove|lock|unlock|hide|show|rename)\b/.test(text))) {
    return {
      handled: false,
      confidence: 0.25,
      reply:
        'That calls for creative architecture & online player-build research — use Auto or Online mode so the Cloud Architect can scan real builds and design it with you.',
      actions: [],
      reason: 'creative_or_question',
    };
  }

  // 4. Rename scene command
  const renameMatch = rawCaseClause.trim().match(/\brename\s+(?:the\s+)?(?:base|scene|build|pack)?\s*(?:to|as)\s+(.+)$/i);
  if (renameMatch) {
    const newName = renameMatch[1].replace(/["']/g, '').trim().slice(0, 48);
    if (newName) {
      return {
        handled: true,
        confidence: 0.93,
        reply: `Renamed your build to "${newName}".`,
        actions: [{ type: 'set_scene_name', name: newName }],
        reason: 'rename_scene',
      };
    }
  }

  // 5. Curated community-trained style blueprints (e.g. "build a nordic village", "make a desert oasis")
  if (
    /\b(?:build|create|make|generate|construct)\b/.test(text) &&
    !/\b(?:whole|entire|existing|all|everything)\b/.test(text) &&
    !isCreativeOrResearch
  ) {
    const matchedStyle = matchCuratedStyle(text);
    if (matchedStyle) {
      return {
        handled: true,
        confidence: 0.89,
        reply: `Built the ${matchedStyle.name} (${matchedStyle.primaryTheme} + ${matchedStyle.accentTheme}). ${matchedStyle.inspirationNotes}`,
        actions: matchedStyle.actions,
        reason: `style_${matchedStyle.id}`,
      };
    }
  }

  // 6. Auto Create full presets
  if (/\b(?:auto[- ]?arrange|arrange|organize|tidy|sort|clean\s*up)\b/.test(text)) {
    actions.push({ type: 'auto_create', preset: 'arrange_current' });
    if (detectedTheme) {
      actions.push({ type: 'apply_theme_all', materialTheme: detectedTheme.id });
    }
    return {
      handled: true,
      confidence: isCreativeOrResearch ? 0.65 : 0.92,
      reply: detectedTheme
        ? `Auto-arranged your pieces and switched the build to ${detectedTheme.label}.`
        : 'Auto-arranged your pieces cleanly on the base deck.',
      actions,
      reason: 'auto_arrange',
    };
  }

  if (/\b(?:playable|real)\s*(?:mcpe\s*)?(?:survival\s*)?(?:hex\s*)?base\b|\bbuild\s+(?:a\s+)?(?:mcpe\s+)?survival\s+(?:hex\s+)?base\b/.test(text)) {
    actions.push({ type: 'auto_create', preset: 'survival_hex' });
    if (detectedTheme) actions.push({ type: 'apply_theme_all', materialTheme: detectedTheme.id });
    return {
      handled: true,
      confidence: 0.93,
      reply:
        'Built a real Playable Survival Hex Base with open walkable doorways, interior stairs, Level-30 Enchanting Tower, Smelter & Forge, Storage Vault (24 chests & barrels), Starter Cabin, lightable Nether Portal, and real lit water canals!',
      actions,
      reason: 'preset_survival_hex',
    };
  }

  if (/\bhex\s*fortress\b/.test(text) && !isCreativeOrResearch) {
    actions.push({ type: 'auto_create', preset: 'hex_fortress' });
    if (detectedTheme) actions.push({ type: 'apply_theme_all', materialTheme: detectedTheme.id });
    return {
      handled: true,
      confidence: 0.91,
      reply: 'Built the Hex Fortress Base with twin watchtowers, enchanting tower, forge, house, portal, and fountain.',
      actions,
      reason: 'preset_hex_fortress',
    };
  }
  if (/\bcastle\s*keep\b/.test(text) && !isCreativeOrResearch) {
    actions.push({ type: 'auto_create', preset: 'castle_keep' });
    if (detectedTheme) actions.push({ type: 'apply_theme_all', materialTheme: detectedTheme.id });
    return {
      handled: true,
      confidence: 0.91,
      reply: 'Built the Castle Keep with walled courtyard and 4 corner watchtowers.',
      actions,
      reason: 'preset_castle_keep',
    };
  }
  if (/\bvillage\s*square\b/.test(text) && !isCreativeOrResearch) {
    actions.push({ type: 'auto_create', preset: 'village_square' });
    if (detectedTheme) actions.push({ type: 'apply_theme_all', materialTheme: detectedTheme.id });
    return {
      handled: true,
      confidence: 0.91,
      reply: 'Built the Village Square around a central fountain.',
      actions,
      reason: 'preset_village_square',
    };
  }

  // 7. Clear scene
  if (/\b(?:clear|reset|wipe|empty)\s*(?:the\s*)?(?:scene|base|all|everything)\b/.test(text)) {
    return {
      handled: true,
      confidence: 0.94,
      reply: 'Cleared the scene so you can start fresh.',
      actions: [{ type: 'clear_scene' }],
      reason: 'clear_scene',
    };
  }

  // 8. Lock / Unlock / Hide / Show layers
  if (/\b(?:lock|unlock|freeze|unfreeze)\b/.test(text)) {
    const unlock = /\b(?:unlock|unfreeze)\b/.test(text);
    const targetPrefab = findMentionedPrefab(text) ?? (/\ball\b/.test(text) ? 'all' : 'selected');
    return {
      handled: true,
      confidence: 0.9,
      reply: `${unlock ? 'Unlocked' : 'Locked'} ${targetPrefab === 'selected' ? 'the selected structure' : targetPrefab}.`,
      actions: [{ type: 'update_layer', target: targetPrefab, locked: !unlock }],
      reason: unlock ? 'unlock' : 'lock',
    };
  }
  if (/\b(?:hide|show|unhide)\b/.test(text)) {
    const show = /\b(?:show|unhide)\b/.test(text);
    const targetPrefab = findMentionedPrefab(text) ?? (/\ball\b/.test(text) ? 'all' : 'selected');
    return {
      handled: true,
      confidence: 0.9,
      reply: `${show ? 'Shown' : 'Hidden'} ${targetPrefab === 'selected' ? 'the selected structure' : targetPrefab}.`,
      actions: [{ type: 'update_layer', target: targetPrefab, visible: show }],
      reason: show ? 'show' : 'hide',
    };
  }

  // 9. Add one or more modular prefabs (with open-slot non-overlapping placement)
  if (/\b(?:add|place|spawn|put|insert|drop)\b/.test(text)) {
    const usedIds = new Set<PrefabId>();
    for (const entry of PREFAB_SYNONYMS) {
      for (const re of entry.patterns) {
        const match = text.match(re);
        if (match && match.index !== undefined && !usedIds.has(entry.id)) {
          // Ensure "enchanting tower" isn't double-counted as "watchtower"
          if (entry.id === 'watchtower' && usedIds.has('enchant_tower')) continue;
          usedIds.add(entry.id);
          const before = text.slice(Math.max(0, match.index - 24), match.index);
          const count = parseLeadingCount(before);
          actions.push({
            type: 'add_prefab',
            prefabId: entry.id,
            count,
            materialTheme: detectedTheme?.id,
          });
          notes.push(`${count > 1 ? `${count}× ` : ''}${PREFAB_BY_ID[entry.id].shortName}`);
          break;
        }
      }
    }
    if (actions.length > 0) {
      const confidence = isCreativeOrResearch ? 0.58 : 0.9;
      return {
        handled: true,
        confidence,
        reply: `Added ${notes.join(', ')}${detectedTheme ? ` in ${detectedTheme.label}` : ''} to your build.`,
        actions,
        reason: 'add_prefabs',
      };
    }
  }

  // 10. Theme swaps (global or targeted)
  if (detectedTheme && /\b(?:theme|style|make|turn|switch|change|convert|paint|set|recolor)\b/.test(text)) {
    if (/\b(?:all|everything|whole|entire|base|scene|it)\b/.test(text)) {
      return {
        handled: true,
        confidence: isCreativeOrResearch ? 0.62 : 0.9,
        reply: `Switched your whole build to the ${detectedTheme.label} material theme.`,
        actions: [{ type: 'apply_theme_all', materialTheme: detectedTheme.id }],
        reason: 'theme_all',
      };
    }
    const targetPrefab = findMentionedPrefab(text);
    return {
      handled: true,
      confidence: isCreativeOrResearch ? 0.58 : 0.87,
      reply: `Applied ${detectedTheme.label} theme to ${targetPrefab ? PREFAB_BY_ID[targetPrefab].shortName : 'the selected structure'}.`,
      actions: [
        {
          type: 'update_layer',
          target: targetPrefab ?? 'selected',
          materialTheme: detectedTheme.id,
        },
      ],
      reason: 'theme_target',
    };
  }

  // 11. Delete / duplicate
  if (/\b(?:delete|remove|trash|erase)\b/.test(text)) {
    const targetPrefab = findMentionedPrefab(text);
    const target = /\ball\b/.test(text) ? 'clear' : targetPrefab ?? 'selected';
    if (target === 'clear') {
      return {
        handled: true,
        confidence: 0.92,
        reply: 'Cleared all structures from the scene.',
        actions: [{ type: 'clear_scene' }],
        reason: 'clear_all',
      };
    }
    return {
      handled: true,
      confidence: 0.9,
      reply: `Removed ${targetPrefab ? PREFAB_BY_ID[targetPrefab].shortName : 'the selected structure'}.`,
      actions: [{ type: 'remove_layer', target }],
      reason: 'remove_layer',
    };
  }

  if (/\b(?:duplicate|copy|clone)\b/.test(text)) {
    const targetPrefab = findMentionedPrefab(text);
    return {
      handled: true,
      confidence: 0.9,
      reply: `Duplicated ${targetPrefab ? PREFAB_BY_ID[targetPrefab].shortName : 'the selected structure'}.`,
      actions: [{ type: 'duplicate_layer', target: targetPrefab ?? 'selected' }],
      reason: 'duplicate_layer',
    };
  }

  // 12. Quick placement: center / ground / stack
  if (/\b(?:ground|y\s*=?\s*0|drop\s+to\s+floor)\b/.test(text)) {
    return {
      handled: true,
      confidence: 0.9,
      reply: 'Grounded the selected piece to Y=0.',
      actions: [{ type: 'ground_selected' }],
      reason: 'ground',
    };
  }
  if (/\b(?:stack|on\s*top|snap\s*(?:to\s*)?deck)\b/.test(text)) {
    return {
      handled: true,
      confidence: 0.88,
      reply: 'Stacked the selected structure flush on top.',
      actions: [{ type: 'stack_selected' }],
      reason: 'stack',
    };
  }
  if (/\bcenter\b/.test(text)) {
    return {
      handled: true,
      confidence: 0.9,
      reply: 'Centered the selected structure at X=0, Z=0.',
      actions: [{ type: 'center_selected' }],
      reason: 'center',
    };
  }

  // 13. Transform: rotate, mirror, move/nudge, scale
  const targetPrefab = findMentionedPrefab(text) ?? 'selected';
  const targetLabel =
    targetPrefab === 'selected' ? 'selected structure' : PREFAB_BY_ID[targetPrefab].shortName;

  if (/\b(?:rotate|turn|spin)\b/.test(text)) {
    const degMatch = text.match(/(\d{2,3})\s*(?:°|deg|degrees?)?/);
    const deg = degMatch ? Number(degMatch[1]) : 90;
    return {
      handled: true,
      confidence: 0.9,
      reply: `Rotated ${targetLabel} by ${deg}°.`,
      actions: [{ type: 'update_layer', target: targetPrefab, rotateBy: deg }],
      reason: 'rotate',
    };
  }

  if (/\b(?:mirror|flip)\b/.test(text)) {
    return {
      handled: true,
      confidence: 0.88,
      reply: `Mirrored ${targetLabel}.`,
      actions: [{ type: 'update_layer', target: targetPrefab, flipX: true }],
      reason: 'mirror',
    };
  }

  if (/\b(?:scale|resize|bigger|larger|smaller|shrink)\b/.test(text)) {
    const pctMatch = text.match(/(\d{2,3})\s*%/);
    if (pctMatch) {
      const scale = Math.max(0.5, Math.min(2.0, Number(pctMatch[1]) / 100));
      return {
        handled: true,
        confidence: 0.9,
        reply: `Scaled ${targetLabel} to ${Math.round(scale * 100)}%.`,
        actions: [{ type: 'update_layer', target: targetPrefab, scale }],
        reason: 'scale_pct',
      };
    }
    const grow = /\b(?:bigger|larger|grow|up)\b/.test(text);
    return {
      handled: true,
      confidence: 0.85,
      reply: `${grow ? 'Enlarged' : 'Shrank'} ${targetLabel}.`,
      actions: [{ type: 'update_layer', target: targetPrefab, scaleDelta: grow ? 0.2 : -0.2 }],
      reason: 'scale_rel',
    };
  }

  const moveMatch = text.match(/\b(?:move|nudge|shift|slide|lift|raise|lower|drop)\b/);
  if (moveMatch) {
    const distMatch = text.match(/(\d{1,3})/);
    const amount = distMatch ? Math.min(60, Number(distMatch[1])) : 4;
    let dx = 0;
    let dy = 0;
    let dz = 0;
    if (/\bleft\b/.test(text)) dx -= amount;
    if (/\bright\b/.test(text)) dx += amount;
    if (/\b(?:up|lift|raise|higher)\b/.test(text)) dy += amount;
    if (/\b(?:down|lower|drop)\b/.test(text)) dy -= amount;
    if (/\b(?:back|north|away)\b/.test(text)) dz -= amount;
    if (/\b(?:front|forward|south|closer)\b/.test(text)) dz += amount;

    if (dx !== 0 || dy !== 0 || dz !== 0) {
      return {
        handled: true,
        confidence: 0.88,
        reply: `Moved ${targetLabel} (${[
          dx ? `X ${dx > 0 ? `+${dx}` : dx}` : '',
          dy ? `Y ${dy > 0 ? `+${dy}` : dy}` : '',
          dz ? `Z ${dz > 0 ? `+${dz}` : dz}` : '',
        ]
          .filter(Boolean)
          .join(', ')}).`,
        actions: [{ type: 'update_layer', target: targetPrefab, dx, dy, dz }],
        reason: 'move',
      };
    }
  }

  return {
    handled: false,
    confidence: 0.3,
    reply:
      'I couldn’t map that offline. Try "build a nordic village", "add 2 deepslate towers", "check my base", "list styles", or switch to Auto/Online so the Cloud Architect can scan real player builds!',
    actions: [],
    reason: 'unrecognized',
  };
}

/**
 * Trained deterministic, zero-network tool-calling router (System-1 offline engine).
 * Supports single commands, player-inspired style blueprints, scene checks, and
 * chained multi-clause instructions ("clear the scene then build a castle keep and make it deepslate").
 */
export function routeOfflineCommand(
  rawPrompt: string,
  scene?: SceneSummaryPayload | null
): OfflineRouteResult {
  const trimmed = rawPrompt.trim();
  if (!trimmed) {
    return {
      handled: false,
      confidence: 0,
      reply: 'Type a command like "build a dark citadel", "add 2 towers", or ask Cloud Architect to scan player builds.',
      actions: [],
      reason: 'empty',
    };
  }

  // First try single-clause evaluation (keeps multi-prefab "add 2 watchtowers and a fountain" unified!)
  const hasExplicitChain = /\b(?:and\s+then|then)\b|;/.test(trimmed);
  if (!hasExplicitChain && !/\band\s+(?:make|turn|switch|rotate|move|rename|lock|unlock|hide|show|auto[- ]?arrange)\b/i.test(trimmed)) {
    return routeSingleClause(trimmed, trimmed, scene);
  }

  const parts = trimmed
    .split(/\s*(?:\band\s+then\b|\bthen\b|;|(?:\band\b(?=\s+(?:make|turn|switch|rotate|move|nudge|rename|lock|unlock|hide|show|auto[- ]?arrange|delete|remove|add|build|create)\b)))\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    return routeSingleClause(trimmed, trimmed, scene);
  }

  const allActions: AiBuilderAction[] = [];
  const replies: string[] = [];
  let minConfidence = 1;

  for (const part of parts.slice(0, 6)) {
    const res = routeSingleClause(part, part, scene);
    if (!res.handled || res.confidence < 0.78) {
      return {
        handled: false,
        confidence: Math.min(minConfidence, res.confidence),
        reply:
          'Part of that request needs creative thinking or online player-build research. Use Auto or Online mode to let Cloud Architect handle it.',
        actions: [],
        reason: `chain_handoff_${res.reason}`,
      };
    }
    allActions.push(...res.actions);
    if (res.reply) replies.push(res.reply);
    if (res.confidence < minConfidence) minConfidence = res.confidence;
  }

  return {
    handled: true,
    confidence: minConfidence,
    reply: replies.join(' '),
    actions: allActions,
    reason: 'chained_commands',
  };
}
