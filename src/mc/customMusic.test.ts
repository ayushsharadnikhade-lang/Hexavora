import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import {
  buildCustomMusicMcAddon,
  ensureUniqueTrackSlugs,
  renderDiscIconPng,
  renderMusicPackIconPng,
  renderNoteblockTexturePng,
  synthesizeDemoWavBytes,
  type CustomMusicTrack,
} from './customMusic';

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function hasPngSignature(bytes: Uint8Array): boolean {
  return bytes.length > 24 && PNG_MAGIC.every((b, i) => bytes[i] === b);
}

function makeFakeOggBytes(label: string): Uint8Array {
  const enc = new TextEncoder();
  const payload = enc.encode(`OggS\x00\x02fake-vorbis-${label}`);
  return new Uint8Array(payload);
}

test('ensureUniqueTrackSlugs normalizes and deduplicates colliding song names', () => {
  const tracks: CustomMusicTrack[] = [
    {
      id: '1',
      title: 'My Track!',
      artist: '',
      slug: '',
      labelHex: '#F59E0B',
      oggBytes: makeFakeOggBytes('1'),
      durationSec: 12,
      channels: 1,
      volume: 1,
    },
    {
      id: '2',
      title: 'My Track!',
      artist: 'Remix',
      slug: '',
      labelHex: '#22C55E',
      oggBytes: makeFakeOggBytes('2'),
      durationSec: 14,
      channels: 2,
      volume: 0.9,
    },
    {
      id: '3',
      title: 'my track',
      artist: '',
      slug: 'my_track',
      labelHex: '#00F0FF',
      oggBytes: makeFakeOggBytes('3'),
      durationSec: 8,
      channels: 1,
      volume: 1.2,
    },
  ];

  const out = ensureUniqueTrackSlugs(tracks);
  const slugs = out.map((t) => t.slug);
  assert.equal(new Set(slugs).size, 3);
  assert.equal(slugs[0], 'my_track');
  assert.equal(slugs[1], 'my_track_2');
  assert.equal(slugs[2], 'my_track_3');
});

test('procedural PNG renderers produce valid PNG headers and dimensions', () => {
  const disc = renderDiscIconPng('#F59E0B');
  const side = renderNoteblockTexturePng('side', '#22C55E');
  const top = renderNoteblockTexturePng('top', '#22C55E');
  const icon = renderMusicPackIconPng('#00F0FF');

  for (const img of [disc, side, top, icon]) {
    assert.ok(hasPngSignature(img), 'Expected valid PNG magic bytes');
  }

  const readDim = (png: Uint8Array) => {
    const v = new DataView(png.buffer, png.byteOffset, png.byteLength);
    return [v.getUint32(16, false), v.getUint32(20, false)] as const;
  };
  assert.deepEqual(readDim(disc), [16, 16]);
  assert.deepEqual(readDim(side), [16, 16]);
  assert.deepEqual(readDim(top), [16, 16]);
  assert.deepEqual(readDim(icon), [64, 64]);
});

test('synthesizeDemoWavBytes produces valid RIFF/WAVE PCM headers for both presets', () => {
  for (const preset of ['arcade', 'lofi'] as const) {
    const wav = synthesizeDemoWavBytes(preset);
    const ascii = (start: number, len: number) =>
      String.fromCharCode(...wav.subarray(start, start + len));
    assert.equal(ascii(0, 4), 'RIFF');
    assert.equal(ascii(8, 4), 'WAVE');
    assert.equal(ascii(12, 4), 'fmt ');
    assert.equal(ascii(36, 4), 'data');
    assert.ok(wav.byteLength > 100_000, 'Expected multi-second PCM audio payload');
  }
});

test('buildCustomMusicMcAddon generates non-replacing BP + RP .mcaddon with streaming OGG', async () => {
  const result = await buildCustomMusicMcAddon({
    packName: 'Night Drive Mix',
    namespace: 'bs_music',
    noteParticles: true,
    includeRecipes: true,
    tracks: [
      {
        id: 't1',
        title: 'Neon Highway',
        artist: 'Synth',
        slug: 'neon_highway',
        labelHex: '#F59E0B',
        oggBytes: makeFakeOggBytes('neon'),
        durationSec: 42.5,
        channels: 1,
        volume: 1.0,
      },
      {
        id: 't2',
        title: 'Neon Highway',
        artist: 'LoFi',
        slug: 'neon_highway',
        labelHex: '#00F0FF',
        oggBytes: makeFakeOggBytes('lofi'),
        durationSec: 18,
        channels: 2,
        volume: 0.85,
      },
    ],
  });

  assert.equal(result.filename, 'night_drive_mix.mcaddon');
  assert.equal(result.trackCount, 2);
  assert.equal(result.discCommands.length, 2);

  const zip = await JSZip.loadAsync(result.bytes);
  const paths = Object.keys(zip.files).filter((p) => !zip.files[p].dir);

  const bpManifestRaw = await zip.file('night_drive_mix_BP/manifest.json')!.async('string');
  const rpManifestRaw = await zip.file('night_drive_mix_RP/manifest.json')!.async('string');
  const bpManifest = JSON.parse(bpManifestRaw);
  const rpManifest = JSON.parse(rpManifestRaw);

  // BP links RP and uses stable @minecraft/server 1.14.0 (no experimental toggle needed)
  assert.ok(bpManifest.dependencies.some((d: { uuid?: string }) => d.uuid === rpManifest.header.uuid));
  assert.ok(
    bpManifest.dependencies.some(
      (d: { module_name?: string; version?: string }) =>
        d.module_name === '@minecraft/server' && d.version === '1.14.0'
    )
  );

  // sound_definitions.json streams custom OGG tracks without .ogg extension
  const soundDefs = JSON.parse(
    await zip.file('night_drive_mix_RP/sounds/sound_definitions.json')!.async('string')
  );
  const defKeys = Object.keys(soundDefs.sound_definitions);
  assert.deepEqual(defKeys, ['bs_music.disc.neon_highway', 'bs_music.disc.neon_highway_2']);

  for (const key of defKeys) {
    const def = soundDefs.sound_definitions[key];
    assert.equal(def.category, 'record');
    assert.equal(def.sounds[0].stream, true);
    assert.ok(!def.sounds[0].name.endsWith('.ogg'), 'Bedrock sound_definitions must omit .ogg');
  }

  // OGG binaries present inside RP/sounds/custom_discs/
  assert.ok(zip.file('night_drive_mix_RP/sounds/custom_discs/neon_highway.ogg'));
  assert.ok(zip.file('night_drive_mix_RP/sounds/custom_discs/neon_highway_2.ogg'));

  // Custom block, custom disc items, crafting recipes, script & mcfunction fallbacks
  assert.ok(zip.file('night_drive_mix_BP/blocks/custom_noteblock.json'));
  assert.ok(zip.file('night_drive_mix_BP/items/disc_neon_highway.json'));
  assert.ok(zip.file('night_drive_mix_BP/items/disc_neon_highway_2.json'));
  assert.ok(zip.file('night_drive_mix_BP/recipes/custom_noteblock.json'));
  assert.ok(zip.file('night_drive_mix_BP/recipes/disc_neon_highway.json'));
  assert.ok(zip.file('night_drive_mix_BP/scripts/main.js'));
  assert.ok(zip.file('night_drive_mix_BP/functions/bs_music_give_all.mcfunction'));
  assert.ok(zip.file('night_drive_mix_BP/functions/bs_music_stop.mcfunction'));
  assert.ok(zip.file('night_drive_mix_BP/functions/play_neon_highway.mcfunction'));
  assert.ok(zip.file('night_drive_mix_BP/functions/play_neon_highway_2.mcfunction'));

  // Script must handle BOTH vanilla Jukebox (with read-only safe system.run) & Custom Noteblock
  const mainJs = await zip.file('night_drive_mix_BP/scripts/main.js')!.async('string');
  assert.ok(mainJs.includes('world.beforeEvents.playerInteractWithBlock.subscribe'));
  assert.ok(mainJs.includes('block.typeId !== "minecraft:jukebox"'));
  assert.ok(mainJs.includes('event.isFirstEvent === false'));
  assert.ok(mainJs.includes('event.cancel = true'));
  assert.ok(mainJs.includes('system.run(() =>'));
  assert.ok(mainJs.includes('world.afterEvents.playerBreakBlock.subscribe'));
  assert.ok(mainJs.includes('registerCustomComponent("bs_music:noteblock_player"'));
  // Ensure generated script has valid JavaScript syntax
  const stripped = mainJs.replace(/^import .*$/gm, '');
  assert.doesNotThrow(() => new Function(stripped), 'scripts/main.js must be syntactically valid');

  // Guide must explain both Jukebox and Custom Noteblock usage + audio restart note
  const guide = await zip.file('night_drive_mix_BP/MUSIC_GUIDE.txt')!.async('string');
  assert.ok(guide.includes('Vanilla Jukebox'));
  assert.ok(guide.includes('Custom Noteblock'));
  assert.ok(guide.includes('reopen Minecraft'));

  // Crucial guarantee: zero vanilla music discs replaced!
  const vanillaDiscs = ['13', 'cat', 'blocks', 'chirp', 'far', 'mall', 'mellohi', 'stal', 'strad', 'ward', '11', 'wait', 'pigstep', 'otherside', 'relic', 'creator', 'precipice'];
  for (const p of paths) {
    assert.ok(!p.includes('/sounds/music/'), `Must not touch vanilla music folder: ${p}`);
    for (const vd of vanillaDiscs) {
      assert.ok(
        !p.endsWith(`/records/${vd}.ogg`),
        `Must not overwrite vanilla disc ${vd}: ${p}`
      );
    }
  }
});

test('buildCustomMusicMcAddon respects disabled recipes and rejects empty track lists', async () => {
  await assert.rejects(() =>
    buildCustomMusicMcAddon({ packName: 'Empty', tracks: [] })
  );

  const built = await buildCustomMusicMcAddon({
    packName: 'No Recipes',
    includeRecipes: false,
    tracks: [
      {
        id: 'x',
        title: 'Solo Beat',
        artist: '',
        slug: 'solo_beat',
        labelHex: '#A855F7',
        oggBytes: makeFakeOggBytes('solo'),
        durationSec: 10,
        channels: 1,
        volume: 1,
      },
    ],
  });
  const zip = await JSZip.loadAsync(built.bytes);
  const paths = Object.keys(zip.files);
  assert.ok(paths.every((p) => !p.includes('/recipes/')));
});
