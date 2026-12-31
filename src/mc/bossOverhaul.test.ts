import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildKaliyaAnimationControllerJson,
  buildKaliyaAnimationsJson,
  buildKaliyaBehaviorEntityJson,
  buildKaliyaClientEntityJson,
  buildKaliyaGeometryJson,
  buildKaliyaRenderControllerJson,
} from './kaliyaNaag';
import {
  buildRaktabijaAnimationControllerJson,
  buildRaktabijaAnimationsJson,
  buildRaktabijaBehaviorEntityJson,
  buildRaktabijaClientEntityJson,
  buildRaktabijaEchoAnimationsJson,
  buildRaktabijaEchoBehaviorEntityJson,
  buildRaktabijaEchoClientEntityJson,
  buildRaktabijaEchoGeometryJson,
  buildRaktabijaEchoRenderControllerJson,
  buildRaktabijaGeometryJson,
  buildRaktabijaRenderControllerJson,
} from './raktabija';
import {
  buildMahadevAnimationControllerJson,
  buildMahadevAnimationsJson,
  buildMahadevBehaviorEntityJson,
  buildMahadevClientEntityJson,
  buildMahadevGeometryJson,
  buildMahadevRenderControllerJson,
} from './mahadev';
import {
  buildVishnuAnimationControllerJson,
  buildVishnuAnimationsJson,
  buildVishnuBehaviorEntityJson,
  buildVishnuClientEntityJson,
  buildVishnuGeometryJson,
  buildVishnuRenderControllerJson,
} from './vishnu';
import {
  parseBedrockAnimations,
  parseBedrockGeometry,
  sampleBonePose,
  type BedrockPerFaceUvMap,
} from './bedrockPreviewParser';

interface RawClientEntity {
  format_version: string;
  'minecraft:client_entity': {
    description: {
      identifier: string;
      geometry: Record<string, string>;
      animations: Record<string, string>;
      scripts: { animate: string[] };
      render_controllers: string[];
      animation_controllers?: unknown;
    };
  };
}

interface RawBehaviorEntity {
  'minecraft:entity': {
    description: { identifier: string };
  };
}

interface RawController {
  animation_controllers: Record<
    string,
    {
      initial_state: string;
      states: Record<
        string,
        {
          animations?: string[];
          transitions?: Array<Record<string, string>>;
        }
      >;
    }
  >;
}

interface RawRenderController {
  render_controllers: Record<string, unknown>;
}

interface RawGeo {
  'minecraft:geometry': Array<{
    description: { identifier: string; texture_width: number; texture_height: number };
    bones: Array<{
      name: string;
      parent?: string;
      pivot: number[];
      cubes?: Array<{
        origin: number[];
        size: number[];
        pivot?: number[];
        rotation?: number[];
        uv: number[] | BedrockPerFaceUvMap;
      }>;
    }>;
  }>;
}

function assertRigIntegrity(rawGeo: unknown, expectedId: string, label: string) {
  const geoJson = rawGeo as RawGeo;
  const entry = geoJson['minecraft:geometry'][0];
  assert.equal(entry.description.identifier, expectedId, `${label}: geometry ID changed`);
  const tw = entry.description.texture_width;
  const th = entry.description.texture_height;
  assert.ok(tw > 0 && th > 0, `${label}: invalid texture dimensions`);

  const parsed = parseBedrockGeometry(rawGeo);
  const byName = new Map(parsed.bones.map((b) => [b.name, b]));
  assert.equal(byName.size, parsed.bones.length, `${label}: duplicate bone names detected`);

  for (const bone of parsed.bones) {
    assert.ok(
      bone.pivot.every((v) => Number.isFinite(v)),
      `${label}: non-finite pivot on bone ${bone.name}`
    );
    if (bone.parent) {
      assert.ok(
        byName.has(bone.parent),
        `${label}: bone ${bone.name} references missing parent ${bone.parent}`
      );
    }
    // Check zero cyclic parenting
    const seen = new Set<string>();
    let cur = bone.name;
    while (cur) {
      assert.ok(!seen.has(cur), `${label}: cyclic parent chain at bone ${cur}`);
      seen.add(cur);
      cur = byName.get(cur)?.parent ?? '';
    }
  }

  for (const rawBone of entry.bones) {
    for (const cube of rawBone.cubes ?? []) {
      assert.ok(
        cube.origin.every((v) => Number.isFinite(v)) && cube.size.every((v) => Number.isFinite(v) && v >= 0),
        `${label}: invalid cube bounds in bone ${rawBone.name}`
      );
      if (cube.pivot) {
        assert.ok(cube.pivot.every((v) => Number.isFinite(v)), `${label}: non-finite cube pivot in ${rawBone.name}`);
      }
      if (cube.rotation) {
        assert.ok(
          cube.rotation.every((v) => Number.isFinite(v)),
          `${label}: non-finite cube rotation in ${rawBone.name}`
        );
      }
      if (!Array.isArray(cube.uv)) {
        for (const [face, faceUv] of Object.entries(cube.uv)) {
          if (!faceUv) continue;
          const [u, v] = faceUv.uv;
          const [uw, vh] = faceUv.uv_size;
          assert.ok(
            u >= 0 && v >= 0 && u + uw <= tw && v + vh <= th,
            `${label}: UV out of bounds on ${rawBone.name}.${face}: [${u},${v}]+[${uw},${vh}] vs ${tw}x${th}`
          );
        }
      }
    }
  }

  return byName;
}

function assertAnimationsAtAllSpeeds(rawAnims: unknown, label: string, maxSafeScale = 1.6) {
  const anims = parseBedrockAnimations(rawAnims);
  const speeds = [0.5, 1, 1.5, 2];
  const sampleFractions = [0, 0.25, 0.5, 0.75, 1];

  for (const [animName, anim] of Object.entries(anims)) {
    const baseLen = anim.length && anim.length > 0 ? anim.length : 2.0;
    for (const speed of speeds) {
      for (const frac of sampleFractions) {
        const t = frac * baseLen * speed;
        for (const boneName of Object.keys(anim.bones)) {
          const pose = sampleBonePose(anim, boneName, t);
          for (const axis of ['x', 'y', 'z'] as const) {
            assert.ok(
              Number.isFinite(pose.rotationDeg[axis]),
              `${label}.${animName}.${boneName} non-finite rot.${axis} at t=${t}`
            );
            assert.ok(
              Number.isFinite(pose.position[axis]),
              `${label}.${animName}.${boneName} non-finite pos.${axis} at t=${t}`
            );
            assert.ok(
              Number.isFinite(pose.scale[axis]) && pose.scale[axis] > 0 && pose.scale[axis] <= maxSafeScale,
              `${label}.${animName}.${boneName} unsafe scale.${axis}=${pose.scale[axis]} at t=${t}`
            );
          }
        }
      }
    }
  }
  return anims;
}

function assertControllerWiring(
  rawBp: unknown,
  rawClient: unknown,
  rawCtrl: unknown,
  rawRc: unknown,
  rawAnims: unknown,
  expected: { entityId: string; geoId: string; ctrlId: string; rcId: string }
) {
  const bp = rawBp as RawBehaviorEntity;
  const client = rawClient as RawClientEntity;
  const ctrl = rawCtrl as RawController;
  const rc = rawRc as RawRenderController;
  const anims = (rawAnims as { animations: Record<string, unknown> }).animations;

  assert.equal(bp['minecraft:entity'].description.identifier, expected.entityId);
  assert.equal(client.format_version, '1.10.0', `${expected.entityId}: client entity must stay 1.10.0`);
  assert.equal(client['minecraft:client_entity'].description.identifier, expected.entityId);
  assert.equal(client['minecraft:client_entity'].description.geometry.default, expected.geoId);
  assert.equal(client['minecraft:client_entity'].description.animation_controllers, undefined);
  assert.ok(client['minecraft:client_entity'].description.render_controllers.includes(expected.rcId));
  assert.ok(rc.render_controllers[expected.rcId], `${expected.entityId}: missing render controller ${expected.rcId}`);

  const def = ctrl.animation_controllers[expected.ctrlId];
  assert.ok(def, `${expected.entityId}: missing animation controller ${expected.ctrlId}`);
  assert.ok(def.states[def.initial_state], `${expected.entityId}: initial state missing`);

  const clientAnims = client['minecraft:client_entity'].description.animations;
  for (const [stateName, state] of Object.entries(def.states)) {
    for (const alias of state.animations ?? []) {
      const fullId = clientAnims[alias];
      assert.ok(fullId, `${expected.entityId}.${stateName}: animation alias '${alias}' not registered in client entity`);
      assert.ok(anims[fullId], `${expected.entityId}.${stateName}: animation '${fullId}' missing from animations JSON`);
    }
    for (const tr of state.transitions ?? []) {
      for (const target of Object.keys(tr)) {
        assert.ok(def.states[target], `${expected.entityId}.${stateName}: transition target '${target}' missing`);
      }
    }
  }
}

test('Overhaul QA — Boss 01 Kaliya Naag: 5 hoods, articulated jaws & 3-bone tail, zero detached lunges', () => {
  const bones = assertRigIntegrity(buildKaliyaGeometryJson(), 'geometry.bs_kaliya_naag', 'Kaliya');
  const hoods = [...bones.keys()].filter((n) => n.startsWith('hood_') && n !== 'hoods_group');
  assert.equal(hoods.length, 5, 'Kaliya must have EXACTLY 5 hoods');
  for (const suffix of ['center', 'left_1', 'right_1', 'left_2', 'right_2']) {
    assert.ok(bones.has(`hood_${suffix}`), `Missing hood_${suffix}`);
    assert.ok(bones.has(`head_${suffix}`), `Missing head_${suffix}`);
    assert.ok(bones.has(`jaw_${suffix}`), `Missing jaw_${suffix}`);
    assert.equal(bones.get(`head_${suffix}`)?.parent, `hood_${suffix}`);
    assert.equal(bones.get(`jaw_${suffix}`)?.parent, `head_${suffix}`);
  }
  assert.equal(bones.has('hood_left_3'), false);
  assert.equal(bones.has('hood_right_3'), false);
  assert.equal(bones.get('tail_mid')?.parent, 'tail_segment');
  assert.equal(bones.get('tail_tip')?.parent, 'tail_mid');

  const anims = assertAnimationsAtAllSpeeds(buildKaliyaAnimationsJson(), 'Kaliya');
  for (const [animName, anim] of Object.entries(anims)) {
    for (const [boneName, boneAnim] of Object.entries(anim.bones)) {
      if (boneName.startsWith('hood_') || boneName.startsWith('head_') || boneName === 'hoods_group') {
        assert.equal(
          boneAnim.position,
          undefined,
          `Kaliya.${animName}.${boneName} must not translate/detach head or hood position`
        );
      }
    }
  }

  assertControllerWiring(
    buildKaliyaBehaviorEntityJson(),
    buildKaliyaClientEntityJson(),
    buildKaliyaAnimationControllerJson(),
    buildKaliyaRenderControllerJson(),
    buildKaliyaAnimationsJson(),
    {
      entityId: 'bs:kaliya_naag',
      geoId: 'geometry.bs_kaliya_naag',
      ctrlId: 'controller.animation.kaliya_naag.main',
      rcId: 'controller.render.kaliya_naag',
    }
  );
});

test('Overhaul QA — Boss 02 Raktabija & Echo: 4 articulated arms, articulated legs, stable Echo Siphon', () => {
  const bones = assertRigIntegrity(buildRaktabijaGeometryJson(), 'geometry.bs_raktabija', 'Raktabija');
  const armBones = [...bones.keys()].filter((n) => n.startsWith('arm_'));
  assert.equal(armBones.length, 4, 'Raktabija must have EXACTLY 4 upper-arm roots');
  for (const side of ['upper_left', 'upper_right', 'lower_left', 'lower_right']) {
    assert.equal(bones.get(`forearm_${side}`)?.parent, `arm_${side}`);
    assert.equal(bones.get(`hand_${side}`)?.parent, `forearm_${side}`);
  }
  for (const side of ['left', 'right']) {
    assert.equal(bones.get(`leg_${side}`)?.parent, 'legs');
    assert.equal(bones.get(`shin_${side}`)?.parent, `leg_${side}`);
    assert.equal(bones.get(`foot_${side}`)?.parent, `shin_${side}`);
  }
  assert.ok(bones.has('aura_core'));

  const echoBones = assertRigIntegrity(buildRaktabijaEchoGeometryJson(), 'geometry.bs_raktabija_echo', 'RaktabijaEcho');
  assert.equal([...echoBones.keys()].filter((n) => n.startsWith('arm_')).length, 4);
  assert.ok(echoBones.has('leg_left') && echoBones.has('leg_right') && echoBones.has('torso') && echoBones.has('head'));

  const anims = assertAnimationsAtAllSpeeds(buildRaktabijaAnimationsJson(), 'Raktabija');
  assertAnimationsAtAllSpeeds(buildRaktabijaEchoAnimationsJson(), 'RaktabijaEcho');
  // Echo Siphon must keep body stable (no spinning root/body rotation)
  const siphon = anims.echo_siphon;
  assert.ok(siphon);
  for (const t of [0, 0.4, 0.8, 1.2]) {
    const bodyRot = sampleBonePose(siphon, 'body', t).rotationDeg;
    assert.ok(Math.abs(bodyRot.y) <= 15, `echo_siphon must not spin the body: y=${bodyRot.y}`);
  }

  assertControllerWiring(
    buildRaktabijaBehaviorEntityJson(),
    buildRaktabijaClientEntityJson(),
    buildRaktabijaAnimationControllerJson(),
    buildRaktabijaRenderControllerJson(),
    buildRaktabijaAnimationsJson(),
    {
      entityId: 'bs:raktabija',
      geoId: 'geometry.bs_raktabija',
      ctrlId: 'controller.animation.raktabija.main',
      rcId: 'controller.render.raktabija',
    }
  );
  // Echo entity ID & render controller preserved
  assert.equal(
    (buildRaktabijaEchoBehaviorEntityJson() as RawBehaviorEntity)['minecraft:entity'].description.identifier,
    'bs:raktabija_echo'
  );
  assert.equal(
    (buildRaktabijaEchoClientEntityJson() as RawClientEntity)['minecraft:client_entity'].description.geometry.default,
    'geometry.bs_raktabija_echo'
  );
  assert.ok(
    (buildRaktabijaEchoRenderControllerJson() as RawRenderController).render_controllers['controller.render.raktabija_echo']
  );
});

test('Overhaul QA — Boss 03 Mahadev: articulated limbs, Trishul parented in hand_right, controlled third eye', () => {
  const bones = assertRigIntegrity(buildMahadevGeometryJson(), 'geometry.bs_mahadev', 'Mahadev');
  for (const side of ['left', 'right']) {
    assert.equal(bones.get(`forearm_${side}`)?.parent, `arm_${side}`);
    assert.equal(bones.get(`hand_${side}`)?.parent, `forearm_${side}`);
    assert.equal(bones.get(`leg_${side}`)?.parent, 'legs');
    assert.equal(bones.get(`shin_${side}`)?.parent, `leg_${side}`);
    assert.equal(bones.get(`foot_${side}`)?.parent, `shin_${side}`);
  }
  assert.equal(bones.get('trishul')?.parent, 'hand_right', 'Trishul must be parented directly inside hand_right');
  assert.ok(bones.has('third_eye') && bones.has('crescent_halo') && bones.has('hair'));

  const anims = assertAnimationsAtAllSpeeds(buildMahadevAnimationsJson(), 'Mahadev', 1.35);
  for (const [animName, anim] of Object.entries(anims)) {
    if (!anim.bones.third_eye) continue;
    for (const t of [0, 0.3, 0.6, 1.0, 1.5]) {
      const s = sampleBonePose(anim, 'third_eye', t).scale;
      assert.ok(s.x <= 1.3 && s.y <= 1.3, `Mahadev.${animName} third_eye over-scaled: ${s.x},${s.y}`);
    }
  }

  assertControllerWiring(
    buildMahadevBehaviorEntityJson(),
    buildMahadevClientEntityJson(),
    buildMahadevAnimationControllerJson(),
    buildMahadevRenderControllerJson(),
    buildMahadevAnimationsJson(),
    {
      entityId: 'bs:mahadev',
      geoId: 'geometry.bs_mahadev',
      ctrlId: 'controller.animation.mahadev.main',
      rcId: 'controller.render.mahadev',
    }
  );
});

test('Overhaul QA — Boss 04 Lord Vishnu: 4 articulated arms, 12-spoke halo, undistorted Vishvarupa', () => {
  const bones = assertRigIntegrity(buildVishnuGeometryJson(), 'geometry.bs_vishnu_guardian', 'Vishnu');
  assert.equal([...bones.keys()].filter((n) => n.startsWith('arm_')).length, 4);
  const attrParents: Record<string, string> = {
    sudarshana_chakra: 'hand_upper_right',
    panchajanya_conch: 'hand_upper_left',
    pink_lotus: 'hand_lower_right',
    kaumodaki_mace: 'hand_lower_left',
  };
  for (const [attr, hand] of Object.entries(attrParents)) {
    assert.equal(bones.get(attr)?.parent, hand, `${attr} must be permanently parented to ${hand}`);
  }
  for (const side of ['left', 'right']) {
    assert.equal(bones.get(`leg_${side}`)?.parent, 'legs');
    assert.equal(bones.get(`shin_${side}`)?.parent, `leg_${side}`);
    assert.equal(bones.get(`foot_${side}`)?.parent, `shin_${side}`);
  }

  // Verify mandala_halo has hub (2) + outer ring (24) + inner ring (12) + EXACTLY 12 radial spokes = 50 cubes
  const haloRaw = (buildVishnuGeometryJson() as RawGeo)['minecraft:geometry'][0].bones.find(
    (b) => b.name === 'mandala_halo'
  );
  assert.ok(haloRaw && haloRaw.cubes, 'mandala_halo cubes missing');
  const radialSpokes = haloRaw.cubes.filter((c) => Math.abs(c.size[0] - 1.3) < 0.01 && c.size[1] > 14);
  assert.equal(radialSpokes.length, 12, 'mandala_halo must have EXACTLY 12 radial spokes');
  assert.equal(haloRaw.cubes.length, 50, 'mandala_halo must contain hub + outer + inner + 12 spokes');

  const anims = assertAnimationsAtAllSpeeds(buildVishnuAnimationsJson(), 'Vishnu', 1.35);
  assert.equal(
    anims.vishvarupa.bones.torso?.position,
    undefined,
    'Vishnu vishvarupa must not distort/lift torso position'
  );
  for (const t of [0, 0.6, 1.2, 1.8, 2.6]) {
    const hs = sampleBonePose(anims.vishvarupa, 'mandala_halo', t).scale;
    const cs = sampleBonePose(anims.vishvarupa, 'sudarshana_chakra', t).scale;
    assert.ok(hs.x <= 1.3 && cs.x <= 1.25, `vishvarupa scale exceeded restraint: halo=${hs.x}, chakra=${cs.x}`);
  }

  assertControllerWiring(
    buildVishnuBehaviorEntityJson(),
    buildVishnuClientEntityJson(),
    buildVishnuAnimationControllerJson(),
    buildVishnuRenderControllerJson(),
    buildVishnuAnimationsJson(),
    {
      entityId: 'bs:vishnu_guardian',
      geoId: 'geometry.bs_vishnu_guardian',
      ctrlId: 'controller.animation.vishnu.main',
      rcId: 'controller.render.vishnu',
    }
  );
});
