import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  buildJavaAddonDatapack,
  buildJavaPaintingResourcePack,
  buildJavaStructureDatapack,
  JAVA_ADDON_PRESETS,
  mapBlockIdToJava,
} from './javaEdition';
import { MINECRAFT_BLOCKS } from './palette';
import { voxelizeImage, type RawImageBuffer } from './voxelizer';

function makeTestLandscape(w = 32, h = 24): RawImageBuffer {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      data[i] = y < 6 ? 130 : 120;
      data[i + 1] = y < 6 ? 190 : 100;
      data[i + 2] = y < 6 ? 240 : 75;
      data[i + 3] = 255;
    }
  }
  return { width: w, height: h, data };
}

test('mapBlockIdToJava remaps Bedrock-only block IDs to valid Java Edition identifiers', () => {
  assert.equal(mapBlockIdToJava('minecraft:brick_block'), 'minecraft:bricks');
  assert.equal(mapBlockIdToJava('minecraft:end_bricks'), 'minecraft:end_stone_bricks');
  assert.equal(mapBlockIdToJava('minecraft:hardened_clay'), 'minecraft:terracotta');
  assert.equal(mapBlockIdToJava('minecraft:lit_pumpkin'), 'minecraft:jack_o_lantern');
  assert.equal(mapBlockIdToJava('minecraft:magma'), 'minecraft:magma_block');
  assert.equal(mapBlockIdToJava('minecraft:mud_brick'), 'minecraft:mud_bricks');
  assert.equal(mapBlockIdToJava('minecraft:nether_brick'), 'minecraft:nether_bricks');
  assert.equal(mapBlockIdToJava('minecraft:red_nether_brick'), 'minecraft:red_nether_bricks');
  assert.equal(mapBlockIdToJava('minecraft:snow'), 'minecraft:snow_block');
  assert.equal(mapBlockIdToJava('minecraft:light_block'), 'minecraft:light');
  assert.equal(mapBlockIdToJava('minecraft:stone'), 'minecraft:stone');
});

test('Java structure datapack uses 1.21+ function/ folder and 1.20.4 functions/ folder with valid pack.mcmeta', async () => {
  const buf = makeTestLandscape(20, 16);
  const grid = voxelizeImage(buf, MINECRAFT_BLOCKS, {
    mode: 'relief',
    width: 20,
    depth: 6,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: true,
    invertDepth: false,
  });

  const modern = await buildJavaStructureDatapack(grid, {
    name: 'Test Castle',
    namespace: 'hex_test',
    version: '1.21.4',
    kind: 'structure',
  });
  const modernZip = await JSZip.loadAsync(modern.bytes);
  const modernMeta = JSON.parse(await modernZip.file('pack.mcmeta')!.async('string'));
  assert.equal(modernMeta.pack.pack_format, 61);
  assert.ok(modernZip.file('data/hex_test/function/build.mcfunction'));
  assert.ok(modernZip.file('data/hex_test/function/clear.mcfunction'));
  assert.ok(modernZip.file('data/minecraft/tags/function/load.json'));
  const buildFn = await modernZip.file('data/hex_test/function/build.mcfunction')!.async('string');
  assert.ok(buildFn.includes('fill ') || buildFn.includes('setblock '));
  assert.ok(!buildFn.includes('minecraft:magma '), 'Bedrock magma ID should be mapped to magma_block');
  assert.ok(!buildFn.includes('minecraft:brick_block'), 'Bedrock brick_block ID should be mapped to bricks');

  const legacy = await buildJavaStructureDatapack(grid, {
    name: 'Test Castle',
    namespace: 'hex_test',
    version: '1.20.4',
    kind: 'structure',
  });
  const legacyZip = await JSZip.loadAsync(legacy.bytes);
  const legacyMeta = JSON.parse(await legacyZip.file('pack.mcmeta')!.async('string'));
  assert.equal(legacyMeta.pack.pack_format, 26);
  assert.ok(legacyZip.file('data/hex_test/functions/build.mcfunction'));
  assert.ok(legacyZip.file('data/minecraft/tags/functions/load.json'));
});

test('Java terrain datapack validates terrain and outputs place_terrain.mcfunction', async () => {
  const grid = voxelizeImage(makeTestLandscape(32, 24), MINECRAFT_BLOCKS, {
    mode: 'terrain',
    width: 32,
    depth: 20,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
    terrainStyle: 'canyon',
    terrainWaterLevel: 18,
    terrainTrees: false,
    terrainStrata: true,
    terrainTrimSky: true,
    terrainSeed: 303,
  });

  const built = await buildJavaStructureDatapack(grid, {
    name: 'Red Canyon',
    namespace: 'hx_canyon',
    version: '1.21.1',
    kind: 'terrain',
  });
  const zip = await JSZip.loadAsync(built.bytes);
  const meta = JSON.parse(await zip.file('pack.mcmeta')!.async('string'));
  assert.equal(meta.pack.pack_format, 48);
  assert.ok(zip.file('data/hx_canyon/function/place_terrain.mcfunction'));
  assert.equal(built.buildCommand, '/function hx_canyon:place_terrain');
});

test('Java painting resource pack exports individual PNGs (not kz.png atlas)', async () => {
  const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const built = await buildJavaPaintingResourcePack({
    name: 'My Paintings',
    version: '1.21.4',
    resolution: 2,
    assignments: {
      sunset: {
        slotId: 'sunset',
        imageUrl: 'data:image/png;base64,AAAA',
        imageLabel: 'Sunset Test',
        fit: 'cover',
        style: 'hd',
        frame: 'gold',
        matteColor: '#12181E',
      },
      pigscene: {
        slotId: 'pigscene',
        imageUrl: 'data:image/png;base64,AAAA',
        imageLabel: 'Pig Test',
        fit: 'contain',
        style: 'pixel',
        frame: 'wood',
        matteColor: '#000000',
      },
    },
    renderSlotPng: async () => fakePng,
  });

  const zip = await JSZip.loadAsync(built.bytes);
  const meta = JSON.parse(await zip.file('pack.mcmeta')!.async('string'));
  assert.equal(meta.pack.pack_format, 46);
  assert.equal(built.assignedCount, 2);
  assert.ok(zip.file('assets/minecraft/textures/painting/sunset.png'));
  assert.ok(zip.file('assets/minecraft/textures/painting/pigscene.png'));
  assert.equal(zip.file('textures/painting/kz.png'), null, 'Java resource pack must not emit Bedrock kz.png atlas');
  assert.ok(zip.file('pack.png'));
});

test('All 4 Java addon datapacks build cleanly with version-appropriate syntax', async () => {
  for (const preset of JAVA_ADDON_PRESETS) {
    const modern = await buildJavaAddonDatapack(preset.id, { version: '1.21.4' });
    const modernZip = await JSZip.loadAsync(modern.bytes);
    const meta = JSON.parse(await modernZip.file('pack.mcmeta')!.async('string'));
    assert.equal(meta.pack.pack_format, 61);
    assert.ok(modernZip.file(`data/${modern.namespace}/function/${preset.primaryCommand}.mcfunction`));

    if (preset.id === 'all_harvest_qol') {
      const toggleFn = await modernZip
        .file(`data/${modern.namespace}/function/toggle_magnet.mcfunction`)!
        .async('string');
      assert.ok(
        toggleFn.indexOf('scoreboard players set magnet_prev hx_qol 0') <
          toggleFn.indexOf('execute if score magnet_prev hx_qol matches 1'),
        'toggle_magnet must snapshot current state before flipping'
      );
      const giveTools = await modernZip
        .file(`data/${modern.namespace}/function/give_tools.mcfunction`)!
        .async('string');
      assert.ok(giveTools.includes('custom_name='), 'Java 1.21.4 must use item component syntax');
    }

    if (preset.id === 'neon_blades') {
      const legacy = await buildJavaAddonDatapack(preset.id, { version: '1.20.4' });
      const legacyZip = await JSZip.loadAsync(legacy.bytes);
      const kit = await legacyZip
        .file(`data/${legacy.namespace}/functions/give_kit.mcfunction`)!
        .async('string');
      assert.ok(kit.includes('Enchantments:['), 'Java 1.20.4 must use legacy NBT syntax');
    }
  }
});
