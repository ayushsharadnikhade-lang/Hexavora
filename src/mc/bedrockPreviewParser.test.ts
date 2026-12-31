import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import {
  BOSS_INSPECT_TARGETS,
  evalMolang,
  parseBedrockAnimations,
  parseBedrockGeometry,
  sampleBonePose,
} from './bedrockPreviewParser';
import { buildKaliyaAnimationsJson, buildKaliyaGeometryJson } from './kaliyaNaag';
import { buildRaktabijaAnimationsJson, buildRaktabijaGeometryJson } from './raktabija';
import {
  buildMahadevAnimationsJson,
  buildMahadevGeometryJson,
  buildMahaviraSwordAnimationsJson,
  buildMahaviraSwordAttachableJson,
  buildMahaviraSwordGeometryJson,
} from './mahadev';
import {
  buildSuryaputraArmourAnimationsJson,
  buildSuryaputraArmourGeometryJson,
  buildVishnuAnimationsJson,
  buildVishnuGeometryJson,
} from './vishnu';
import { toMcpeHinglish } from './hinglish';
import { buildChakraMcAddon, DEFAULT_CHAKRA_CONFIG } from './chakraSystem';
import { buildMythicDungeon } from './mythicDungeons';

test('evalMolang evaluates Bedrock degree-based trig and arithmetic safely', () => {
  assert.ok(Math.abs(evalMolang('math.sin(90)', 0) - 1) < 1e-6);
  assert.ok(Math.abs(evalMolang('math.cos(0)', 0) - 1) < 1e-6);
  assert.ok(Math.abs(evalMolang('6 + math.sin(query.anim_time * 90) * 4', 1) - 10) < 1e-6);
  assert.ok(Math.abs(evalMolang('-12 + 4 * 2', 0) - -4) < 1e-6);
  assert.equal(evalMolang('math.clamp(25, 0, 10)', 0), 10);
});

test('all 3 boss geometries & catalog animations parse and sample finite poses', () => {
  const rigs = [
    { id: 'kaliya_naag', geo: buildKaliyaGeometryJson(), anims: buildKaliyaAnimationsJson() },
    { id: 'raktabija', geo: buildRaktabijaGeometryJson(), anims: buildRaktabijaAnimationsJson() },
    { id: 'mahadev', geo: buildMahadevGeometryJson(), anims: buildMahadevAnimationsJson() },
    { id: 'vishnu', geo: buildVishnuGeometryJson(), anims: buildVishnuAnimationsJson() },
    { id: 'suryaputra_armour', geo: buildSuryaputraArmourGeometryJson(), anims: buildSuryaputraArmourAnimationsJson() },
  ] as const;

  for (const r of rigs) {
    const parsedGeo = parseBedrockGeometry(r.geo);
    assert.ok(parsedGeo.bones.length >= 4, `${r.id} should have multiple bones`);
    const parsedAnims = parseBedrockAnimations(r.anims);
    const meta = BOSS_INSPECT_TARGETS.find((t) => t.id === r.id)!;

    for (const entry of meta.animations) {
      const anim = parsedAnims[entry.shortId];
      assert.ok(anim, `${r.id} missing animation ${entry.shortId}`);
      for (const bone of parsedGeo.bones) {
        for (const t of [0, anim.length * 0.5, anim.length]) {
          const pose = sampleBonePose(anim, bone.name, t);
          for (const v of [
            pose.rotationDeg.x,
            pose.rotationDeg.y,
            pose.rotationDeg.z,
            pose.position.x,
            pose.position.y,
            pose.position.z,
            pose.scale.x,
            pose.scale.y,
            pose.scale.z,
          ]) {
            assert.ok(Number.isFinite(v), `${r.id}.${entry.shortId}.${bone.name} non-finite`);
          }
        }
      }
    }
  }

  const swordGeo = parseBedrockGeometry(buildMahaviraSwordGeometryJson());
  assert.ok(swordGeo.bones.length >= 1);
});

test('toMcpeHinglish removes all Devanagari characters cleanly', () => {
  const samples = [
    'कालिया नाग — मुख्य बॉस!',
    'प्राचीन कालकोठरी का लेवल 10 पूर्ण करें',
    'महावीर तलवार व शैव त्रिशूल मुद्रा प्राप्त हुई!',
    'ॐ दिव्य प्रहार तरंग!',
  ];
  for (const s of samples) {
    const converted = toMcpeHinglish(s);
    assert.equal(/[\u0900-\u097F]/.test(converted), false, `Left Devanagari in: ${converted}`);
    assert.ok(converted.length > 0);
  }
});

test('MCPE addon exports upright Mahavira Sword animations, zero Devanagari in scripts, non-blocking particles, and 10-level waves', async () => {
  const dummyPng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const orbIcons = {
    root: dummyPng,
    sacral: dummyPng,
    solar: dummyPng,
    heart: dummyPng,
    throat: dummyPng,
    third_eye: dummyPng,
    crown: dummyPng,
  };
  const built = await buildChakraMcAddon(
    { ...DEFAULT_CHAKRA_CONFIG, includeMythicDungeons: true },
    { orbIcons, medallionIcon: dummyPng }
  );
  const zip = await JSZip.loadAsync(built.bytes);
  const script = await zip.file('behavior_pack/scripts/main.js')!.async('string');

  // 1) Zero broken Devanagari characters in MCPE script!
  assert.equal(/[\u0900-\u097F]/.test(script), false, 'scripts/main.js must not contain Devanagari glyphs');
  // 2) Mahavira Sword first-person trail & Divine Slash must NOT spawn blocking endrod near player crosshair!
  const swordTrailBlock = script.slice(script.indexOf('CONFIG.mahaviraSwordId'), script.indexOf('CONFIG.mahaviraSwordId') + 850);
  assert.equal(swordTrailBlock.includes('minecraft:endrod'), false, 'Mahavira Sword trail must not spawn blocking endrod');
  const slashBlock = script.slice(script.indexOf('Sweeping Divine Slash'), script.indexOf('Divine Slash Unleashed'));
  assert.equal(slashBlock.includes('minecraft:endrod'), false, 'Divine Slash must not spawn blocking endrod');
  // 3) Real 10-level dungeon wave & loot chest systems present
  assert.ok(script.includes('function spawnDungeonWave'));
  assert.ok(script.includes('function grantDungeonLevelLootChest'));
  for (const id of ['ancient', 'asura', 'shaiva', 'vaishnava']) {
    assert.ok(zip.file(`behavior_pack/functions/bs_chakra/wave_${id}.mcfunction`));
    assert.ok(zip.file(`behavior_pack/functions/bs_chakra/place_${id}.mcfunction`));
  }
  // 4) Mahavira Sword upright first-person & third-person attachable animations exported
  const attachable = JSON.parse(
    await zip.file('resource_pack/attachables/mahavira_sword.attachable.json')!.async('string')
  ) as { 'minecraft:attachable': { description: { animations?: Record<string, string>; scripts?: { animate?: unknown[] } } } };
  assert.ok(attachable['minecraft:attachable'].description.animations?.first_person_hold);
  assert.ok(attachable['minecraft:attachable'].description.animations?.third_person_hold);
  assert.ok(zip.file('resource_pack/animations/mahavira_sword.animation.json'));
  const swordAnims = buildMahaviraSwordAnimationsJson() as { animations: Record<string, unknown> };
  assert.ok(swordAnims.animations['animation.mahavira_sword.first_person']);
  assert.ok(swordAnims.animations['animation.mahavira_sword.third_person']);
  assert.ok((buildMahaviraSwordAttachableJson() as object));

  // 5) Expanded 63x64x63 mythic dungeon dimensions
  for (const id of ['ancient', 'asura', 'shaiva', 'vaishnava'] as const) {
    const d = buildMythicDungeon({ id, level: 10, includeLoot: true });
    assert.equal(d.grid.sizeX, 63);
    assert.equal(d.grid.sizeY, 64);
    assert.equal(d.grid.sizeZ, 63);
  }
});
