import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BOSS_INSPECT_TARGETS,
  computeBedrockBoxUvRects,
  computeBedrockPerFaceUvRects,
  parseBedrockAnimations,
  parseBedrockGeometry,
  sampleBonePose,
  type BedrockBoneDef,
  type BedrockPerFaceUvMap,
  type BossInspectTargetId,
  type ParsedBedrockAnimation,
} from '../mc/bedrockPreviewParser';
import { buildKaliyaAnimationsJson, buildKaliyaGeometryJson } from '../mc/kaliyaNaag';
import { renderKaliyaTextureBytes } from '../mc/kaliyaNaagTexture';
import { buildRaktabijaAnimationsJson, buildRaktabijaGeometryJson } from '../mc/raktabija';
import { renderRaktabijaTextureBytes } from '../mc/raktabijaTexture';
import {
  buildMahadevAnimationsJson,
  buildMahadevGeometryJson,
  buildMahaviraSwordGeometryJson,
} from '../mc/mahadev';
import {
  renderMahadevTextureBytes,
  renderMahaviraSwordModelTextureBytes,
} from '../mc/mahadevTexture';
import {
  buildSuryaputraArmourAnimationsJson,
  buildSuryaputraArmourGeometryJson,
  buildVishnuAnimationsJson,
  buildVishnuGeometryJson,
} from '../mc/vishnu';
import {
  renderSuryaputraArmourTextureBytes,
  renderVishnuTextureBytes,
} from '../mc/vishnuTexture';

interface BossModelViewport3DProps {
  targetId: BossInspectTargetId;
  animShortId: string;
  playing: boolean;
  speed: number;
  resetSignal: number;
  scrubTime: number | null;
  onTimeUpdate?: (time: number, duration: number) => void;
}

const DEG_TO_RAD = Math.PI / 180;
const UNIT = 1 / 16; // 16 Bedrock pixels = 1 block/meter

function createBoxGeometryWithBedrockUvs(
  sx: number,
  sy: number,
  sz: number,
  u: number,
  v: number,
  perFaceUv: BedrockPerFaceUvMap | undefined,
  tw: number,
  th: number,
  inflate: number,
  mirror: boolean
): THREE.BoxGeometry {
  const geom = new THREE.BoxGeometry(
    Math.max(0.04, sx + inflate * 2) * UNIT,
    Math.max(0.04, sy + inflate * 2) * UNIT,
    Math.max(0.04, sz + inflate * 2) * UNIT
  );
  const rects = perFaceUv
    ? computeBedrockPerFaceUvRects(perFaceUv, tw, th, mirror)
    : computeBedrockBoxUvRects(u, v, sx, sy, sz, tw, th, mirror);
  const uv = geom.attributes.uv as THREE.BufferAttribute;
  // Each face of BoxGeometry has 4 vertices: (0: TL, 1: TR, 2: BL, 3: BR)
  for (let face = 0; face < 6; face++) {
    const r = rects[face];
    const base = face * 4;
    uv.setXY(base + 0, r.u0, r.v1);
    uv.setXY(base + 1, r.u1, r.v1);
    uv.setXY(base + 2, r.u0, r.v0);
    uv.setXY(base + 3, r.u1, r.v0);
  }
  uv.needsUpdate = true;
  return geom;
}

interface BoneNode {
  def: BedrockBoneDef;
  group: THREE.Group;
  restPos: THREE.Vector3;
  restRot: THREE.Euler;
}

const EMISSIVE_BONES = new Set([
  'aura_core',
  'third_eye',
  'crescent_halo',
  'trishul_blade',
  'sword_aura',
  'mandala_halo',
  'sudarshana_chakra',
  'solar_halo',
]);

function buildBedrockRig(
  rawGeo: unknown,
  material: THREE.Material,
  glowMaterial: THREE.Material
): { root: THREE.Group; bones: Map<string, BoneNode> } {
  const parsed = parseBedrockGeometry(rawGeo);
  const bones = new Map<string, BoneNode>();
  const root = new THREE.Group();

  // Pass 1: Create THREE.Group for every bone
  for (const def of parsed.bones) {
    const group = new THREE.Group();
    group.name = def.name;
    bones.set(def.name, {
      def,
      group,
      restPos: new THREE.Vector3(),
      restRot: new THREE.Euler(
        -def.rotation[0] * DEG_TO_RAD,
        -def.rotation[1] * DEG_TO_RAD,
        def.rotation[2] * DEG_TO_RAD,
        'ZYX'
      ),
    });
  }

  // Pass 2: Attach hierarchy using relative pivot coordinates
  for (const def of parsed.bones) {
    const node = bones.get(def.name)!;
    const parentNode = def.parent ? bones.get(def.parent) : undefined;
    const px = def.pivot[0];
    const py = def.pivot[1];
    const pz = def.pivot[2];
    const ppx = parentNode ? parentNode.def.pivot[0] : 0;
    const ppy = parentNode ? parentNode.def.pivot[1] : 0;
    const ppz = parentNode ? parentNode.def.pivot[2] : 0;

    node.restPos.set(-(px - ppx) * UNIT, (py - ppy) * UNIT, (pz - ppz) * UNIT);
    node.group.position.copy(node.restPos);
    node.group.rotation.copy(node.restRot);

    if (parentNode) parentNode.group.add(node.group);
    else root.add(node.group);

    const boneMat = EMISSIVE_BONES.has(def.name) ? glowMaterial : material;

    // Attach cubes relative to this bone's pivot (with optional per-cube pivot/rotation!)
    for (const c of def.cubes) {
      const geom = createBoxGeometryWithBedrockUvs(
        c.size[0],
        c.size[1],
        c.size[2],
        c.uv[0],
        c.uv[1],
        c.perFaceUv,
        parsed.textureWidth,
        parsed.textureHeight,
        c.inflate,
        c.mirror
      );
      const mesh = new THREE.Mesh(geom, boneMat);
      mesh.castShadow = !EMISSIVE_BONES.has(def.name);
      mesh.receiveShadow = !EMISSIVE_BONES.has(def.name);
      const cx = c.origin[0] + c.size[0] * 0.5;
      const cy = c.origin[1] + c.size[1] * 0.5;
      const cz = c.origin[2] + c.size[2] * 0.5;

      if (c.rotation) {
        const cp = c.pivot ?? [cx, cy, cz];
        const pivotGroup = new THREE.Group();
        pivotGroup.position.set(-(cp[0] - px) * UNIT, (cp[1] - py) * UNIT, (cp[2] - pz) * UNIT);
        pivotGroup.rotation.set(
          -c.rotation[0] * DEG_TO_RAD,
          -c.rotation[1] * DEG_TO_RAD,
          c.rotation[2] * DEG_TO_RAD,
          'ZYX'
        );
        mesh.position.set(-(cx - cp[0]) * UNIT, (cy - cp[1]) * UNIT, (cz - cp[2]) * UNIT);
        pivotGroup.add(mesh);
        node.group.add(pivotGroup);
      } else {
        mesh.position.set(-(cx - px) * UNIT, (cy - py) * UNIT, (cz - pz) * UNIT);
        node.group.add(mesh);
      }
    }
  }

  return { root, bones };
}

function loadTextureFromPngBytes(
  bytes: Uint8Array,
  maxAnisotropy: number
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'image/png' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.anisotropy = maxAnisotropy;
      tex.needsUpdate = true;
      URL.revokeObjectURL(url);
      resolve(tex);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

async function loadTargetAssets(targetId: BossInspectTargetId): Promise<{
  geo: unknown;
  anims: Record<string, ParsedBedrockAnimation>;
  textureBytes: Uint8Array;
}> {
  switch (targetId) {
    case 'kaliya_naag':
      return {
        geo: buildKaliyaGeometryJson(),
        anims: parseBedrockAnimations(buildKaliyaAnimationsJson()),
        textureBytes: await renderKaliyaTextureBytes(),
      };
    case 'raktabija':
      return {
        geo: buildRaktabijaGeometryJson(),
        anims: parseBedrockAnimations(buildRaktabijaAnimationsJson()),
        textureBytes: await renderRaktabijaTextureBytes(),
      };
    case 'mahadev':
      return {
        geo: buildMahadevGeometryJson(),
        anims: parseBedrockAnimations(buildMahadevAnimationsJson()),
        textureBytes: await renderMahadevTextureBytes(),
      };
    case 'vishnu':
      return {
        geo: buildVishnuGeometryJson(),
        anims: parseBedrockAnimations(buildVishnuAnimationsJson()),
        textureBytes: await renderVishnuTextureBytes(),
      };
    case 'mahavira_sword':
      return {
        geo: buildMahaviraSwordGeometryJson(),
        anims: {},
        textureBytes: await renderMahaviraSwordModelTextureBytes(),
      };
    case 'suryaputra_armour':
      return {
        geo: buildSuryaputraArmourGeometryJson(),
        anims: parseBedrockAnimations(buildSuryaputraArmourAnimationsJson()),
        textureBytes: await renderSuryaputraArmourTextureBytes(),
      };
  }
}

function getAfterDraw(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  return (fn: () => void) => {
    gl.flush();
    requestAnimationFrame(fn);
  };
}

export const BossModelViewport3D: React.FC<BossModelViewport3DProps> = ({
  targetId,
  animShortId,
  playing,
  speed,
  resetSignal,
  scrubTime,
  onTimeUpdate,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    animShortId,
    playing,
    speed,
    scrubTime,
    onTimeUpdate,
    elapsed: 0,
    lastReported: 0,
    cameraResetPending: false,
  });

  useEffect(() => {
    const prevAnim = stateRef.current.animShortId;
    stateRef.current.animShortId = animShortId;
    stateRef.current.playing = playing;
    stateRef.current.speed = speed;
    stateRef.current.scrubTime = scrubTime;
    stateRef.current.onTimeUpdate = onTimeUpdate;
    if (prevAnim !== animShortId) {
      stateRef.current.elapsed = 0;
    }
  }, [animShortId, playing, speed, scrubTime, onTimeUpdate]);

  useEffect(() => {
    stateRef.current.cameraResetPending = true;
  }, [resetSignal]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;

    const meta = BOSS_INSPECT_TARGETS.find((t) => t.id === targetId) ?? BOSS_INSPECT_TARGETS[0];
    const width = Math.max(240, mount.clientWidth);
    const height = Math.max(240, mount.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d16');
    scene.fog = new THREE.FogExp2('#090d16', 0.042);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 1.8;
    controls.maxDistance = 18;

    // 3-point warm/cool atmospheric studio lighting aimed straight at hero front
    const hemi = new THREE.HemisphereLight('#e6f0ff', '#1e1b2e', 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#fff5e4', 2.25);
    keyLight.position.set(5, 10, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(meta.accentHex, 1.7);
    rimLight.position.set(-6, 6, -6);
    scene.add(rimLight);
    const fillLight = new THREE.PointLight(meta.secondaryHex, 3.8, 18, 1.5);
    fillLight.position.set(-2.2, 2.8, 4.2);
    scene.add(fillLight);

    // Grounded arena pedestal disc + glowing rune ring
    const pedestalGroup = new THREE.Group();
    const baseGeo = new THREE.CylinderGeometry(2.7, 3.0, 0.18, 48);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.72,
      metalness: 0.25,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.09;
    baseMesh.receiveShadow = true;
    pedestalGroup.add(baseMesh);

    const ringGeo = new THREE.RingGeometry(2.15, 2.32, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: meta.accentHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.01;
    pedestalGroup.add(ringMesh);
    scene.add(pedestalGroup);

    // Sleek ambient aura particle ring matching active animation color
    const PARTICLE_COUNT = 56;
    const particleGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(PARTICLE_COUNT * 3);
    const pSeeds = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const a = (Math.PI * 2 * i) / PARTICLE_COUNT;
      const r = 1.4 + (i % 5) * 0.28;
      pPositions[i * 3] = Math.cos(a) * r;
      pPositions[i * 3 + 1] = 0.3 + (i % 7) * 0.45;
      pPositions[i * 3 + 2] = Math.sin(a) * r;
      pSeeds[i] = Math.random() * Math.PI * 2;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: meta.accentHex,
      size: 0.11,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Holder for the parsed Bedrock entity rig
    const rigHolder = new THREE.Group();
    scene.add(rigHolder);
    let rigBones: Map<string, BoneNode> = new Map();
    let loadedAnims: Record<string, ParsedBedrockAnimation> = {};
    let loadedTexture: THREE.Texture | null = null;
    let loadedMaterial: THREE.MeshStandardMaterial | null = null;
    let loadedGlowMaterial: THREE.MeshBasicMaterial | null = null;
    const defaultCamPos = new THREE.Vector3(0, 3.2, 7.6);
    const defaultTarget = new THREE.Vector3(0, 1.8, 0);

    const applyDefaultCamera = () => {
      camera.position.copy(defaultCamPos);
      controls.target.copy(defaultTarget);
      controls.update();
    };
    applyDefaultCamera();

    loadTargetAssets(targetId)
      .then(async ({ geo, anims, textureBytes }) => {
        if (disposed) return;
        const maxAniso = renderer.capabilities.getMaxAnisotropy();
        const tex = await loadTextureFromPngBytes(textureBytes, maxAniso);
        if (disposed) {
          tex.dispose();
          return;
        }
        loadedTexture = tex;
        loadedMaterial = new THREE.MeshStandardMaterial({
          map: tex,
          alphaTest: 0.4,
          roughness: targetId === 'mahavira_sword' || targetId === 'suryaputra_armour' ? 0.36 : 0.56,
          metalness: targetId === 'mahavira_sword' || targetId === 'suryaputra_armour' ? 0.48 : 0.22,
          side: THREE.DoubleSide,
        });
        loadedGlowMaterial = new THREE.MeshBasicMaterial({
          map: tex,
          alphaTest: 0.4,
          side: THREE.DoubleSide,
        });
        loadedAnims = anims;
        const rig = buildBedrockRig(geo, loadedMaterial, loadedGlowMaterial);
        rigBones = rig.bones;

        // Rotate Bedrock front (-Z north) to face Three.js camera (+Z front) heroically!
        rig.root.rotation.y = Math.PI;
        rig.root.updateMatrixWorld(true);
        rigHolder.add(rig.root);

        // Auto-frame bounding box cleanly seated at y = 0 (pedestal surface)
        const box = new THREE.Box3().setFromObject(rig.root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        if (targetId === 'mahavira_sword') {
          rig.root.position.set(-center.x, -box.min.y + 0.55, -center.z);
        } else {
          rig.root.position.set(-center.x, -box.min.y, -center.z);
        }
        // Subtle scale normalization so massive bosses & sword fill ~66% of viewport height
        const maxDim = Math.max(size.x, size.y, size.z, 1);
        const fitScale =
          targetId === 'mahavira_sword'
            ? 3.5 / maxDim
            : targetId === 'suryaputra_armour'
              ? 4.0 / maxDim
              : 4.5 / maxDim;
        rigHolder.scale.setScalar(fitScale);

        const fittedH = size.y * fitScale;
        const dist = Math.max(4.5, fittedH * 1.44);
        defaultCamPos.set(dist * 0.34, fittedH * 0.58 + 0.35, dist * 0.96);
        defaultTarget.set(0, fittedH * 0.48 + (targetId === 'mahavira_sword' ? 0.38 : 0), 0);
        applyDefaultCamera();
      })
      .catch(() => {
        // Fallback keeps viewport quiet if texture canvas fails
      });

    const onResize = () => {
      if (!mount || disposed) return;
      const w = Math.max(240, mount.clientWidth);
      const h = Math.max(240, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const afterDraw = getAfterDraw(gl);
    let rafId = 0;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const st = stateRef.current;

      if (st.cameraResetPending) {
        st.cameraResetPending = false;
        applyDefaultCamera();
      }

      const activeMeta =
        meta.animations.find((a) => a.shortId === st.animShortId) ?? meta.animations[0];
      const activeAnim = loadedAnims[st.animShortId];
      const duration =
        targetId === 'mahavira_sword' ? 3.0 : activeAnim?.length ?? 2.5;

      if (st.scrubTime !== null) {
        st.elapsed = Math.max(0, Math.min(duration, st.scrubTime));
      } else if (st.playing) {
        st.elapsed += dt * st.speed;
        if (activeAnim?.holdOnLastFrame) {
          if (st.elapsed > duration) st.elapsed = duration;
        } else if (duration > 0) {
          st.elapsed = st.elapsed % duration;
        }
      }

      const t = st.elapsed;

      // Apply live Bedrock keyframe / Molang animation OR Mahavira Sword showcase pose
      if (targetId === 'mahavira_sword') {
        const swordNode = rigBones.get('sword_root');
        if (swordNode) {
          if (st.animShortId === 'first_person') {
            // Exact fixed upright first-person hold angle from mahavira_sword.animation.json!
            swordNode.group.rotation.set(
              -0.18 + Math.sin(t * 2.4) * 0.04,
              -0.42,
              0.22 + Math.cos(t * 2.0) * 0.03
            );
            rigHolder.rotation.y = 0;
            swordNode.group.position.y = Math.sin(t * 2.2) * 0.08;
          } else if (st.animShortId === 'divine_slash') {
            const p = (t / duration) * Math.PI * 2;
            swordNode.group.rotation.set(Math.sin(p) * 0.95 - 0.35, Math.cos(p) * 0.4, Math.sin(p) * 0.85);
            rigHolder.rotation.y = Math.sin(p) * 0.65;
          } else {
            swordNode.group.rotation.set(0.08, 0, Math.sin(t * 1.5) * 0.06);
            swordNode.group.position.y = Math.sin(t * 2.1) * 0.12;
            rigHolder.rotation.y = t * 0.95;
          }
        }
      } else if (rigBones.size > 0) {
        rigHolder.rotation.y = 0;
        for (const [name, node] of rigBones.entries()) {
          const pose = sampleBonePose(activeAnim, name, t);
          node.group.rotation.set(
            node.restRot.x - pose.rotationDeg.x * DEG_TO_RAD,
            node.restRot.y - pose.rotationDeg.y * DEG_TO_RAD,
            node.restRot.z + pose.rotationDeg.z * DEG_TO_RAD,
            'ZYX'
          );
          node.group.position.set(
            node.restPos.x - pose.position.x * UNIT,
            node.restPos.y + pose.position.y * UNIT,
            node.restPos.z + pose.position.z * UNIT
          );
          node.group.scale.set(
            Math.max(0.05, pose.scale.x),
            Math.max(0.05, pose.scale.y),
            Math.max(0.05, pose.scale.z)
          );
        }
      }

      // Animate themed aura particles matching active attack/state
      if (activeMeta?.fxColor) {
        particleMat.color.set(activeMeta.fxColor);
        ringMat.color.set(activeMeta.fxColor);
      }
      const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      const isBurst =
        st.animShortId === 'toxic_wave' ||
        st.animShortId === 'overcharge_surge' ||
        st.animShortId === 'tandav' ||
        st.animShortId === 'divine_slash' ||
        st.animShortId === 'final_trial' ||
        st.animShortId === 'vishvarupa' ||
        st.animShortId === 'rath_chakra' ||
        st.animShortId === 'constellation' ||
        st.animShortId === 'tide';
      const spinSpeed = isBurst ? 2.1 : 0.75;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const a = (Math.PI * 2 * i) / PARTICLE_COUNT + t * spinSpeed;
        const rBase = isBurst ? 1.85 + Math.sin(t * 4 + pSeeds[i]) * 0.55 : 1.5 + (i % 4) * 0.25;
        const y = 0.25 + ((t * (isBurst ? 1.4 : 0.65) + pSeeds[i]) % 3.2);
        posAttr.setXYZ(i, Math.cos(a) * rBase, y, Math.sin(a) * rBase);
      }
      posAttr.needsUpdate = true;
      ringMesh.rotation.z = t * 0.4;

      if (st.onTimeUpdate && performance.now() - st.lastReported > 80) {
        st.lastReported = performance.now();
        st.onTimeUpdate(t, duration);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      rigHolder.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      if (loadedMaterial) loadedMaterial.dispose();
      if (loadedGlowMaterial) loadedGlowMaterial.dispose();
      if (loadedTexture) loadedTexture.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [targetId]);

  return (
    <div
      ref={mountRef}
      className="relative h-full w-full overflow-hidden rounded-xl bg-[#090d16]"
      aria-label="Interactive 3D Bedrock entity and animation viewer"
    />
  );
};
