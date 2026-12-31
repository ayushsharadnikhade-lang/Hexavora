import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASSET_TYPE_LABELS,
  countGalleryByCategory,
  filterGalleryItems,
  formatGalleryMetaLine,
  GALLERY_CATEGORIES,
  GALLERY_ITEMS_META,
  getGalleryItemById,
  validateGalleryItem,
} from './galleryData';
import { MINECRAFT_BLOCKS } from './palette';
import { validateTerrainGrid } from './terrainEngine';
import { voxelizeImage } from './voxelizer';

test('gallery catalog covers all 5 curated categories with unique IDs', () => {
  assert.ok(GALLERY_ITEMS_META.length >= 19);
  const ids = new Set(GALLERY_ITEMS_META.map((item) => item.id));
  assert.equal(ids.size, GALLERY_ITEMS_META.length);

  const counts = countGalleryByCategory(GALLERY_ITEMS_META);
  assert.equal(counts.all, GALLERY_ITEMS_META.length);
  assert.ok(counts.nature >= 4, 'Expected at least 4 nature items');
  assert.ok(counts.technoblade >= 3, 'Expected at least 3 Technoblade tribute items');
  assert.ok(counts.minecraft >= 5, 'Expected at least 5 Minecraft scenic items');
  assert.ok(counts.architecture >= 2, 'Expected at least 2 architecture items');
  assert.ok(counts.fantasy >= 2, 'Expected at least 2 fantasy items');
  assert.equal(
    counts.nature + counts.technoblade + counts.minecraft + counts.architecture + counts.fantasy,
    counts.all
  );

  assert.deepEqual(
    GALLERY_CATEGORIES.map((c) => c.id),
    ['all', 'nature', 'minecraft', 'technoblade', 'architecture', 'fantasy']
  );
});

test('all gallery items pass schema validation and terrain entries produce valid 3D voxel geometry', () => {
  const synthW = 24;
  const synthH = 18;
  const data = new Uint8ClampedArray(synthW * synthH * 4);
  for (let y = 0; y < synthH; y++) {
    for (let x = 0; x < synthW; x++) {
      const i = (y * synthW + x) * 4;
      data[i] = y < 5 ? 120 : 90;
      data[i + 1] = y < 5 ? 180 : 120;
      data[i + 2] = y < 5 ? 235 : 85;
      data[i + 3] = 255;
    }
  }

  let terrainCount = 0;
  for (const item of GALLERY_ITEMS_META) {
    const res = validateGalleryItem(item);
    assert.equal(res.valid, true, `Gallery item ${item.id} failed validation: ${res.errors.join('; ')}`);
    assert.ok(ASSET_TYPE_LABELS[item.assetType], `Missing label for assetType ${item.assetType}`);

    if (item.assetType === 'terrain_scene') {
      terrainCount++;
      assert.equal(item.recommendedBuildMode, 'terrain');
      assert.ok(item.recommendedTerrainStyle, `${item.id} missing terrain style`);
      const grid = voxelizeImage({ width: synthW, height: synthH, data }, MINECRAFT_BLOCKS, {
        mode: 'terrain',
        width: synthW,
        depth: 18,
        facing: 'south',
        alphaThreshold: 128,
        dither: false,
        hollow: false,
        invertDepth: false,
        terrainStyle: item.recommendedTerrainStyle,
        terrainWaterLevel: item.recommendedTerrainWaterLevel ?? 22,
        terrainTrees: item.recommendedTerrainTrees ?? true,
        terrainStrata: item.recommendedTerrainStrata ?? true,
        terrainTrimSky: item.recommendedTerrainTrimSky ?? true,
        terrainSeed: item.recommendedTerrainSeed ?? 0,
      });
      const report = validateTerrainGrid(grid);
      assert.equal(report.valid, true, `Terrain preset ${item.id} failed validation: ${report.errors.join('; ')}`);
    }
  }
  assert.ok(terrainCount >= 5, `Expected at least 5 terrain_scene entries, got ${terrainCount}`);

  // Regression guard: existing statue/relief/wall entries keep their original modes
  assert.equal(getGalleryItemById(GALLERY_ITEMS_META, 'techno_king')?.recommendedBuildMode, 'relief');
  assert.equal(getGalleryItemById(GALLERY_ITEMS_META, 'techno_monument')?.recommendedBuildMode, 'wall');
  assert.equal(getGalleryItemById(GALLERY_ITEMS_META, 'mc_cherry_village')?.recommendedBuildMode, 'wall');
  assert.equal(getGalleryItemById(GALLERY_ITEMS_META, 'fantasy_jade_dragon')?.recommendedBuildMode, 'wall');
});

test('filterGalleryItems filters by category and search query across title, description, and tags', () => {
  const onlyNature = filterGalleryItems(GALLERY_ITEMS_META, 'nature');
  assert.ok(onlyNature.length >= 4);
  assert.ok(onlyNature.every((item) => item.category === 'nature'));

  const technoByTag = filterGalleryItems(GALLERY_ITEMS_META, 'all', 'potato');
  assert.equal(technoByTag.length, 1);
  assert.equal(technoByTag[0].id, 'techno_monument');

  const caseInsensitive = filterGalleryItems(GALLERY_ITEMS_META, 'minecraft', 'CHERRY');
  assert.equal(caseInsensitive.length, 1);
  assert.equal(caseInsensitive[0].id, 'mc_cherry_village');

  const dragonInFantasy = filterGalleryItems(GALLERY_ITEMS_META, 'fantasy', 'dragon');
  assert.equal(dragonInFantasy.length, 1);
  assert.equal(dragonInFantasy[0].id, 'fantasy_jade_dragon');

  const empty = filterGalleryItems(GALLERY_ITEMS_META, 'nature', 'dragon');
  assert.equal(empty.length, 0);
});

test('gallery lookup and metadata formatting work for builder and painting contexts', () => {
  const king = getGalleryItemById(GALLERY_ITEMS_META, 'techno_king');
  assert.ok(king);
  assert.equal(king.recommendedPaintingW, 4);
  assert.equal(king.recommendedPaintingH, 3);
  assert.equal(formatGalleryMetaLine(king, 'painting'), 'Technoblade · 4×3 blocks · HD photo');
  assert.equal(formatGalleryMetaLine(king, 'builder'), 'Technoblade · Relief · 96 blocks');

  const guardian = getGalleryItemById(GALLERY_ITEMS_META, 'tpl_emerald_face');
  assert.ok(guardian);
  assert.equal(formatGalleryMetaLine(guardian, 'painting'), 'Minecraft · 1×1 blocks · Pixel art');
  assert.equal(getGalleryItemById(GALLERY_ITEMS_META, 'missing_id'), undefined);
});
