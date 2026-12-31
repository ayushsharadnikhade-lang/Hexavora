import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMcItemIcon,
  MC_ITEM_ICONS,
  renderCustomDiscIconUrl,
  renderCustomNoteblockIconUrl,
  shapelessItemsToGrid,
  summarizeRecipeIngredients,
} from './mcItemIcons';
import {
  ARMORY_TABLE_RECIPE,
  GLOW_CORE_RECIPES,
  GLOW_CORE_SWITCHER_RECIPE,
  NEON_ATTACHMENTS,
  NEON_SCOPES,
  NEON_WEAPONS,
  SCOPE_SWITCHER_RECIPE,
} from './neonArsenal';
import { ALL_HARVEST_ITEMS } from './allHarvest';

function collectIdsFromKey(key: Record<string, string>, into: Set<string>) {
  for (const rawId of Object.values(key)) {
    into.add(rawId);
  }
}

test('every recipe ingredient across all 3 addons resolves to a real 16x16 pixel-art icon', () => {
  const usedIds = new Set<string>([
    'minecraft:iron_ingot',
    'minecraft:amethyst_shard',
    'minecraft:redstone',
    'minecraft:copper_ingot',
    'minecraft:planks',
    'minecraft:noteblock',
    'minecraft:paper',
    'tag:minecraft:planks',
  ]);

  collectIdsFromKey(ARMORY_TABLE_RECIPE.key, usedIds);
  collectIdsFromKey(SCOPE_SWITCHER_RECIPE.key, usedIds);
  collectIdsFromKey(GLOW_CORE_SWITCHER_RECIPE.key, usedIds);
  for (const r of Object.values(GLOW_CORE_RECIPES)) collectIdsFromKey(r.key, usedIds);
  for (const s of NEON_SCOPES) collectIdsFromKey(s.recipeKey, usedIds);
  for (const a of NEON_ATTACHMENTS) collectIdsFromKey(a.recipeKey, usedIds);
  for (const w of NEON_WEAPONS) collectIdsFromKey(w.recipeKey, usedIds);
  for (const item of ALL_HARVEST_ITEMS) collectIdsFromKey(item.key, usedIds);

  assert.ok(usedIds.size >= 18, `expected rich ingredient coverage, got ${usedIds.size}`);

  for (const rawId of usedIds) {
    const icon = getMcItemIcon(rawId);
    assert.equal(
      icon.isFallback,
      undefined,
      `ingredient "${rawId}" fell back to missing placeholder icon`
    );
    assert.match(icon.dataUrl, /^data:image\/svg\+xml;charset=utf-8,/);
    const decoded = decodeURIComponent(icon.dataUrl.slice('data:image/svg+xml;charset=utf-8,'.length));
    assert.ok(decoded.includes('viewBox="0 0 16 16"'), `${rawId} missing 16x16 viewBox`);
    assert.ok(decoded.includes('shape-rendering="crispEdges"'), `${rawId} missing crispEdges`);
    assert.ok(decoded.includes('<rect '), `${rawId} SVG contains no pixels`);
  }
});

test('all registered icons produce crisp SVG data URLs with readable names', () => {
  const entries = Object.values(MC_ITEM_ICONS);
  assert.ok(entries.length >= 25);
  for (const meta of entries) {
    assert.ok(meta.label.length > 0);
    assert.match(meta.color, /^#[0-9a-fA-F]{6}$/);
    assert.match(meta.dataUrl, /^data:image\/svg\+xml;charset=utf-8,/);
  }
});

test('summarizeRecipeIngredients tallies quantities accurately', () => {
  const summary = summarizeRecipeIngredients(ARMORY_TABLE_RECIPE.pattern, ARMORY_TABLE_RECIPE.key);
  const byId = Object.fromEntries(summary.map((s) => [s.meta.id, s.count]));
  assert.equal(byId['minecraft:iron_ingot'], 4);
  assert.equal(byId['minecraft:redstone'], 2);
  assert.equal(byId['minecraft:amethyst_shard'], 1);
  assert.equal(byId['minecraft:crafting_table'], 1);
  assert.equal(byId['minecraft:copper_block'], 1);
  assert.equal(summary[0].meta.id, 'minecraft:iron_ingot');
});

test('shapelessItemsToGrid and custom music result icon helpers render valid crisp SVGs', () => {
  const grid = shapelessItemsToGrid(['minecraft:iron_ingot', 'minecraft:redstone', 'minecraft:paper']);
  assert.deepEqual(grid.pattern, ['ABC', '   ', '   ']);
  const summary = summarizeRecipeIngredients(grid.pattern, grid.key);
  assert.equal(summary.length, 3);

  const discUrl = renderCustomDiscIconUrl('#10B981');
  const nbUrl = renderCustomNoteblockIconUrl('#F59E0B');
  assert.ok(decodeURIComponent(discUrl).includes('#10B981'));
  assert.ok(decodeURIComponent(nbUrl).includes('#F59E0B'));
});
