import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  buildSuryaputraArmourAnimationsJson,
  buildSuryaputraArmourGeometryJson,
  buildSuryaputraAttachableJson,
  buildSuryaputraRenderControllersJson,
  SURYAPUTRA_PIECES,
  SURYAPUTRA_POWER_CONFIG,
  SURYAPUTRA_POWERS,
} from './vishnu';
import {
  buildChakraMcAddon,
  DEFAULT_CHAKRA_CONFIG,
  type ChakraAssets,
  type ChakraId,
} from './chakraSystem';
import { buildAmplifiedMythicTemplateAddon } from './amplifiedMythicTemplate';
import {
  parseBedrockAnimations,
  parseBedrockGeometry,
  sampleBonePose,
} from './bedrockPreviewParser';

function createStubAssets(): ChakraAssets {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ids: ChakraId[] = ['root', 'sacral', 'solar', 'heart', 'throat', 'third_eye', 'crown'];
  const orbIcons = Object.fromEntries(ids.map((id) => [id, png])) as Record<ChakraId, Uint8Array>;
  return {
    orbIcons,
    medallionIcon: png,
    suryaputraArmourTexture: png,
    suryaputraIcons: {
      crown: png,
      kavacha: png,
      bracers: png,
      greaves: png,
    },
  };
}

test('Suryaputra Armour geometry fits real Bedrock player skeleton with open-front crown & valid 128x128 UVs', () => {
  const geoJson = buildSuryaputraArmourGeometryJson() as {
    format_version: string;
    'minecraft:geometry': Array<{
      description: {
        identifier: string;
        texture_width: number;
        texture_height: number;
      };
      bones: Array<{
        name: string;
        parent?: string;
        pivot: [number, number, number];
        cubes?: Array<{
          origin: [number, number, number];
          size: [number, number, number];
          uv?: Record<string, { uv: [number, number]; uv_size: [number, number] }> | [number, number];
        }>;
      }>;
    }>;
  };
  assert.equal(geoJson.format_version, '1.12.0');
  const def = geoJson['minecraft:geometry'][0];
  assert.equal(def.description.identifier, 'geometry.bs_suryaputra_armour');
  assert.equal(def.description.texture_width, 128);
  assert.equal(def.description.texture_height, 128);

  const byName = new Map(def.bones.map((b) => [b.name, b]));
  for (const required of [
    'root',
    'waist',
    'body',
    'cape',
    'solar_halo',
    'rightArm',
    'leftArm',
    'rightLeg',
    'leftLeg',
    'head',
  ]) {
    assert.ok(byName.has(required), `Missing player-skeleton bone: ${required}`);
  }

  // Verify non-cyclic parenting and valid finite cube bounds + UVs inside 128x128
  for (const bone of def.bones) {
    const visited = new Set<string>();
    let cur: typeof bone | undefined = bone;
    while (cur) {
      assert.ok(!visited.has(cur.name), `Cycle detected at bone ${cur.name}`);
      visited.add(cur.name);
      cur = cur.parent ? byName.get(cur.parent) : undefined;
    }
    for (const c of bone.cubes ?? []) {
      for (const n of [...c.origin, ...c.size]) {
        assert.ok(Number.isFinite(n), `Non-finite bound in bone ${bone.name}`);
      }
      assert.ok(c.size[0] > 0 && c.size[1] > 0 && c.size[2] > 0, `Zero/negative size in ${bone.name}`);
      if (c.uv && !Array.isArray(c.uv)) {
        for (const face of Object.values(c.uv)) {
          assert.ok(
            face.uv[0] >= 0 &&
              face.uv[1] >= 0 &&
              face.uv[0] + face.uv_size[0] <= 128 &&
              face.uv[1] + face.uv_size[1] <= 128,
            `Out-of-bounds UV in bone ${bone.name}`
          );
        }
      }
    }
  }

  // Open-front crown rule: no cube on `head` may cover the player's eyes/face (y 24..29, z < -3.5) with wide opaque wall
  const head = byName.get('head')!;
  for (const c of head.cubes ?? []) {
    const [ox, oy, oz] = c.origin;
    const [sx, sy, sz] = c.size;
    const coversFrontFace =
      ox <= -2 && ox + sx >= 2 && oy <= 28.5 && oy + sy >= 26 && oz < -3.5 && sz >= 0.5;
    assert.ok(
      !coversFrontFace,
      `Head cube covers the player's face (must remain open-front): ${JSON.stringify(c)}`
    );
  }

  // Parsed via shared preview parser cleanly
  const parsed = parseBedrockGeometry(geoJson);
  assert.ok(parsed.bones.length >= 10);
});

test('Suryaputra Armour attachables preserve real player skin and isolate each slot cleanly', () => {
  const rcJson = buildSuryaputraRenderControllersJson() as {
    format_version: string;
    render_controllers: Record<
      string,
      {
        part_visibility: Array<Record<string, boolean>>;
        textures: string[];
        geometry: string;
      }
    >;
  };
  assert.equal(rcJson.format_version, '1.8.0');

  for (const piece of SURYAPUTRA_PIECES) {
    const att = buildSuryaputraAttachableJson(piece) as {
      format_version: string;
      'minecraft:attachable': {
        description: {
          identifier: string;
          materials: Record<string, string>;
          textures: Record<string, string>;
          geometry: Record<string, string>;
          render_controllers: string[];
        };
      };
    };
    assert.equal(att.format_version, '1.10.0');
    const d = att['minecraft:attachable'].description;
    assert.equal(d.identifier, piece.id);
    assert.equal(d.materials.default, 'armor');
    assert.equal(d.materials.enchanted, 'armor_enchanted');
    assert.equal(d.textures.default, 'textures/models/armor/suryaputra_armour');
    assert.equal(d.geometry.default, 'geometry.bs_suryaputra_armour');
    const ctrlName = `controller.render.suryaputra_${piece.slot}`;
    assert.deepEqual(d.render_controllers, [ctrlName]);
    assert.ok(rcJson.render_controllers[ctrlName], `Missing render controller: ${ctrlName}`);
    assert.equal(rcJson.render_controllers[ctrlName].part_visibility[0]['*'], false);
  }
});

test('Suryaputra animations remain finite & bounded across 0.5x, 1x, 1.5x, and 2x playback speeds', () => {
  const anims = parseBedrockAnimations(buildSuryaputraArmourAnimationsJson());
  assert.ok(anims.idle && anims.rath_chakra);
  const speeds = [0.5, 1, 1.5, 2];
  for (const animName of ['idle', 'rath_chakra'] as const) {
    const clip = anims[animName];
    for (const speed of speeds) {
      for (let i = 0; i <= 10; i++) {
        const t = (i / 10) * (clip.length || 4) * speed;
        for (const bone of ['solar_halo', 'cape', 'rightArm', 'leftArm']) {
          const pose = sampleBonePose(clip, bone, t);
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
            assert.ok(Number.isFinite(v), `Non-finite pose value in ${animName}/${bone} at ${speed}x`);
          }
          assert.ok(
            pose.scale.x >= 0.8 && pose.scale.x <= 1.4,
            `Extreme scale in ${animName}/${bone}: ${pose.scale.x}`
          );
        }
      }
    }
  }
});

test('Centralized SURYAPUTRA_POWER_CONFIG covers all 5 powers with unique triggers & valid cooldowns', () => {
  const fnNames = new Set<string>();
  assert.equal(SURYAPUTRA_POWERS.length, 5);
  for (const power of SURYAPUTRA_POWERS) {
    const cfg = SURYAPUTRA_POWER_CONFIG[power.id];
    assert.ok(cfg, `Missing config for ${power.id}`);
    assert.ok(cfg.minPieces >= 1 && cfg.minPieces <= 4);
    assert.ok(cfg.cooldownTicks >= 40, `Cooldown too short for ${power.id}`);
    assert.ok(cfg.durationTicks > 0, `Duration must be positive for ${power.id}`);
    assert.ok(cfg.soundStart && cfg.soundEnd, `Missing audio cues for ${power.id}`);
    assert.ok(!fnNames.has(cfg.functionName), `Duplicate function name: ${cfg.functionName}`);
    fnNames.add(cfg.functionName);
  }
  assert.ok(SURYAPUTRA_POWER_CONFIG.karna_kavach.soundBlocked);
});

test('Standalone Chakras addon & Amplified Mythic Template bundle full Suryaputra attachables & 5 power functions', async () => {
  const assets = createStubAssets();
  const built = await buildChakraMcAddon(DEFAULT_CHAKRA_CONFIG, assets);
  const zip = await JSZip.loadAsync(built.bytes);

  const requiredFiles = [
    'resource_pack/models/entity/suryaputra_armour.geo.json',
    'resource_pack/textures/models/armor/suryaputra_armour.png',
    'resource_pack/animations/suryaputra_armour.animation.json',
    'resource_pack/render_controllers/suryaputra_armour.render_controllers.json',
    'resource_pack/attachables/suryaputra_crown.attachable.json',
    'resource_pack/attachables/suryaputra_kavacha.attachable.json',
    'resource_pack/attachables/suryaputra_bracers.attachable.json',
    'resource_pack/attachables/suryaputra_greaves.attachable.json',
    'behavior_pack/functions/bs_chakra/surya_tej.mcfunction',
    'behavior_pack/functions/bs_chakra/karna_kavach.mcfunction',
    'behavior_pack/functions/bs_chakra/daanveer_blessing.mcfunction',
    'behavior_pack/functions/bs_chakra/rath_chakra.mcfunction',
    'behavior_pack/functions/bs_chakra/solar_radiance.mcfunction',
  ];
  for (const path of requiredFiles) {
    assert.ok(zip.file(path), `Missing Suryaputra asset in Chakras addon: ${path}`);
  }

  const scriptText = await zip.file('behavior_pack/scripts/main.js')!.async('string');
  for (const marker of [
    'SURYAPUTRA_COOLDOWNS',
    'SURYAPUTRA_ACTIVE',
    'SURYAPUTRA_FRIENDLY_TYPES',
    'triggerSuryaputraPower',
    'playerLeave',
    'entityDie',
    'entityHurt',
    'bs_chakra:surya_tej',
    'bs_chakra:karna_kavach',
    'bs_chakra:daanveer_blessing',
    'bs_chakra:rath_chakra',
    'bs_chakra:solar_radiance',
  ]) {
    assert.ok(scriptText.includes(marker), `Missing server-authoritative marker in main.js: ${marker}`);
  }

  // Ensure Amplified Mythic Template inherits all attachables and 5 power functions automatically
  const templateBuilt = await buildAmplifiedMythicTemplateAddon(
    {
      packName: 'Test Amplified Template',
      difficulty: 'hard',
      seed: 1234,
      size: 64,
      relief: 90,
      waterLevel: 26,
      mythicLevel: 1,
      includeNormalDungeons: true,
      includeInfiniteWorldGen: true,
      includeTrees: true,
      includeStructures: true,
      includeWaterfalls: true,
      includeLoot: true,
      compat: 'universal',
    },
    assets
  );
  const tZip = await JSZip.loadAsync(templateBuilt.bytes);
  for (const path of requiredFiles) {
    assert.ok(tZip.file(path), `Missing Suryaputra asset in Amplified Mythic Template: ${path}`);
  }
});
