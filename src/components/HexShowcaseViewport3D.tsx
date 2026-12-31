import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
import { BLOCK_BY_ID } from '../mc/palette';
import type { BuiltCitadel, CitadelSliceId } from '../mc/hexCitadels';
import { useDeviceTheme } from '../ui/ThemeContext';

export type ShowcaseLighting = 'day' | 'sunset' | 'night';
export type ShowcaseCameraPreset = 'iso' | 'top' | 'front' | 'side';

interface HexShowcaseViewport3DProps {
  citadel: BuiltCitadel;
  explodeAmount: number; // 0 .. 1
  lighting: ShowcaseLighting;
  showHeatmap: boolean;
  showSiegeLines: boolean;
  conceptArtUrl?: string;
  showConceptArt: boolean;
  onToggleConceptArt: () => void;
}

const LIGHTING_PRESETS: Record<
  ShowcaseLighting,
  {
    bg: number;
    hemiSky: number;
    hemiGround: number;
    hemiInt: number;
    keyColor: number;
    keyInt: number;
    rimColor: number;
    rimInt: number;
    emissiveBoost: number;
    exposure: number;
    uiDark: boolean;
  }
> = {
  day: {
    bg: 0xe4ebe7,
    hemiSky: 0xf4f9ff,
    hemiGround: 0x5c685d,
    hemiInt: 0.72,
    keyColor: 0xfff4e2,
    keyInt: 1.32,
    rimColor: 0xc2d8ee,
    rimInt: 0.36,
    emissiveBoost: 0.35,
    exposure: 0.96,
    uiDark: false,
  },
  sunset: {
    bg: 0x261d1e,
    hemiSky: 0xffc699,
    hemiGround: 0x3b2c32,
    hemiInt: 0.66,
    keyColor: 0xff9f59,
    keyInt: 1.48,
    rimColor: 0x7aa0d8,
    rimInt: 0.55,
    emissiveBoost: 1.05,
    exposure: 1.0,
    uiDark: true,
  },
  night: {
    bg: 0x0c1118,
    hemiSky: 0x6f8db8,
    hemiGround: 0x161f29,
    hemiInt: 0.78,
    keyColor: 0xdae8ff,
    keyInt: 1.05,
    rimColor: 0x5c84b8,
    rimInt: 0.62,
    emissiveBoost: 1.45,
    exposure: 1.05,
    uiDark: true,
  },
};

const _matrix = new THREE.Matrix4();
const _color = new THREE.Color();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return true;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param));
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBlockFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    const step = size / 16;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const hash = ((x * 374761393 + y * 668265263) ^ (x * y * 127)) & 255;
        const delta = (hash / 255 - 0.5) * 14;
        const v = Math.round(245 + delta);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x * step, y * step, step, step);
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function rgbToHexNumber(rgb: readonly [number, number, number]): number {
  return (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
}

function disposeGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments || child instanceof THREE.LineLoop) {
      if (child.geometry && !child.userData.sharedGeometry) {
        child.geometry.dispose();
      }
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => {
          if (!m.userData?.sharedMaterial) m.dispose();
        });
      } else if (child.material && !child.material.userData?.sharedMaterial) {
        child.material.dispose();
      }
    }
  }
}

export function HexShowcaseViewport3D({
  citadel,
  explodeAmount,
  lighting,
  showHeatmap,
  showSiegeLines,
  conceptArtUrl,
  showConceptArt,
  onToggleConceptArt,
}: HexShowcaseViewport3DProps) {
  const { profile } = useDeviceTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sliceGroupsRef = useRef<THREE.Group[]>([]);
  const guideRingsRef = useRef<THREE.LineLoop[]>([]);
  const siegeLinesGroupRef = useRef<THREE.Group | null>(null);
  const groundRef = useRef<THREE.GridHelper | null>(null);
  const lightsRef = useRef<{
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
  } | null>(null);
  const sharedRef = useRef<{
    boxGeo: THREE.BoxGeometry;
    faceTex: THREE.CanvasTexture;
    solidMat: THREE.MeshStandardMaterial;
    glassMat: THREE.MeshPhysicalMaterial;
    emissiveMat: THREE.MeshStandardMaterial;
  } | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const cameraRadiusRef = useRef<number>(68);
  const centerYRef = useRef<number>(10);
  const maxSliceGapRef = useRef<number>(7.5);
  const lastCitadelIdRef = useRef<string>('');
  const maxPixelRatioRef = useRef<number>(profile.maxPixelRatio);

  const lightingCfg = LIGHTING_PRESETS[lighting];

  // Mount Three.js renderer once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const software = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !software,
      powerPreference: 'high-performance',
      alpha: false,
    });
    const dpr = Math.min(window.devicePixelRatio || 1, software ? 1 : maxPixelRatioRef.current, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 420);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_PRESETS.night.exposure;
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(LIGHTING_PRESETS.night.bg);
    sceneRef.current = scene;

    // Subtle studio IBL reflections without external HDR files
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.5,
      600
    );
    camera.position.set(54, 42, 54);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !software;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 12;
    controls.maxDistance = 210;
    controls.target.set(0, 10, 0);
    controls.update();
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight(0x6f8db8, 0x161f29, 0.78);
    const key = new THREE.DirectionalLight(0xdae8ff, 1.05);
    key.position.set(42, 68, 36);
    const rim = new THREE.DirectionalLight(0x5c84b8, 0.62);
    rim.position.set(-48, 28, -42);
    scene.add(hemi, key, rim);
    lightsRef.current = { hemi, key, rim };

    const gridHelper = new THREE.GridHelper(96, 24, 0x3a4a5e, 0x1d2733);
    gridHelper.position.y = -0.55;
    scene.add(gridHelper);
    groundRef.current = gridHelper;

    const boxGeo = new THREE.BoxGeometry(0.995, 0.995, 0.995);
    const faceTex = createBlockFaceTexture(Math.min(4, renderer.capabilities.getMaxAnisotropy()));

    const solidMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.74,
      metalness: 0.06,
    });
    solidMat.userData = { sharedMaterial: true };

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      roughness: 0.14,
      metalness: 0.05,
      depthWrite: false,
    });
    glassMat.userData = { sharedMaterial: true };

    const emissiveMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.95,
      roughness: 0.35,
      metalness: 0.0,
    });
    emissiveMat.userData = { sharedMaterial: true };

    sharedRef.current = { boxGeo, faceTex, solidMat, glassMat, emissiveMat };

    // 5 vertical slice groups for zero-rebuild Exploded Layer View
    const sliceGroups: THREE.Group[] = [];
    for (let s = 0; s < 5; s++) {
      const g = new THREE.Group();
      g.name = `citadel_slice_${s}`;
      scene.add(g);
      sliceGroups.push(g);
    }
    sliceGroupsRef.current = sliceGroups;

    const siegeGroup = new THREE.Group();
    siegeGroup.name = 'citadel_siege_lines';
    scene.add(siegeGroup);
    siegeLinesGroupRef.current = siegeGroup;

    let rafId = 0;
    let needsRender = true;
    let alive = true;

    const renderNow = () => {
      if (!alive) return;
      renderer.render(scene, camera);
      needsRender = false;
    };

    const scheduleRender = () => {
      if (!alive) return;
      needsRender = true;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          if (!alive) return;
          if (controls.enableDamping) controls.update();
          if (needsRender) renderNow();
        });
      }
    };
    requestRenderRef.current = scheduleRender;

    controls.addEventListener('change', scheduleRender);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderNow();
    });
    resizeObserver.observe(container);

    renderNow();

    return () => {
      alive = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', scheduleRender);
      controls.dispose();
      sliceGroups.forEach(disposeGroup);
      disposeGroup(siegeGroup);
      boxGeo.dispose();
      faceTex.dispose();
      solidMat.dispose();
      glassMat.dispose();
      emissiveMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update lighting preset
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const lights = lightsRef.current;
    const shared = sharedRef.current;
    const grid = groundRef.current;
    if (!scene || !renderer || !lights || !shared) return;

    const cfg = LIGHTING_PRESETS[lighting];
    scene.background = new THREE.Color(cfg.bg);
    lights.hemi.color.setHex(cfg.hemiSky);
    lights.hemi.groundColor.setHex(cfg.hemiGround);
    lights.hemi.intensity = cfg.hemiInt;
    lights.key.color.setHex(cfg.keyColor);
    lights.key.intensity = cfg.keyInt;
    lights.rim.color.setHex(cfg.rimColor);
    lights.rim.intensity = cfg.rimInt;
    renderer.toneMappingExposure = cfg.exposure;
    shared.emissiveMat.emissiveIntensity = showHeatmap ? 0.35 : cfg.emissiveBoost;

    if (grid) {
      grid.visible = true;
      const mats = Array.isArray(grid.material) ? grid.material : [grid.material];
      mats.forEach((m, idx) => {
        if (m instanceof THREE.LineBasicMaterial) {
          m.color.setHex(
            cfg.uiDark ? (idx === 0 ? 0x3b4d63 : 0x1b2430) : idx === 0 ? 0x8ea09a : 0xc5d2cd
          );
        }
      });
    }

    requestRenderRef.current();
  }, [lighting, showHeatmap]);

  // Rebuild instanced voxel meshes across 5 slice groups when citadel or heatmap changes
  useEffect(() => {
    const sliceGroups = sliceGroupsRef.current;
    const shared = sharedRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const siegeGroup = siegeLinesGroupRef.current;
    if (sliceGroups.length !== 5 || !shared || !camera || !controls || !siegeGroup) return;

    sliceGroups.forEach(disposeGroup);
    guideRingsRef.current = [];
    disposeGroup(siegeGroup);

    const cx = (citadel.bounds.minX + citadel.bounds.maxX) * 0.5;
    const cz = (citadel.bounds.minZ + citadel.bounds.maxZ) * 0.5;
    const baseMinY = citadel.bounds.minY;
    const spanXZ = Math.max(citadel.bounds.sizeX, citadel.bounds.sizeZ);
    const spanY = citadel.bounds.sizeY;
    const radius = Math.max(46, Math.max(spanXZ, spanY * 1.4) * 1.38);
    cameraRadiusRef.current = radius;
    centerYRef.current = spanY * 0.44;
    maxSliceGapRef.current = Math.max(6, Math.min(9.5, spanY * 0.24));

    if (groundRef.current) {
      groundRef.current.scale.setScalar(Math.max(1, spanXZ / 70));
      groundRef.current.position.y = -0.58;
    }

    // Group voxels by slice & material bucket
    const buckets: Array<{
      solid: typeof citadel.voxels;
      glass: typeof citadel.voxels;
      emissive: typeof citadel.voxels;
    }> = Array.from({ length: 5 }, () => ({ solid: [], glass: [], emissive: [] }));

    for (const v of citadel.voxels) {
      const b = buckets[v.slice];
      if (!b) continue;
      if (v.translucent && !showHeatmap) {
        b.glass.push(v);
      } else if (v.emissive && !showHeatmap) {
        b.emissive.push(v);
      } else {
        b.solid.push(v);
      }
    }

    const addBucketMesh = (
      group: THREE.Group,
      list: typeof citadel.voxels,
      material: THREE.Material,
      bucketKind: 'solid' | 'glass' | 'emissive'
    ) => {
      if (list.length === 0) return;
      const mesh = new THREE.InstancedMesh(shared.boxGeo, material, list.length);
      mesh.userData = { sharedGeometry: true };
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);

      for (let i = 0; i < list.length; i++) {
        const v = list[i];
        _pos.set(v.x - cx, v.y - baseMinY, v.z - cz);
        _matrix.compose(_pos, _quat, _scale);
        mesh.setMatrixAt(i, _matrix);

        if (showHeatmap && bucketKind === 'solid') {
          if (v.spawnRisk) {
            _color.setHex(0xef4444); // Monster spawn-risk crimson
          } else if (v.lit) {
            _color.setHex(0x22c55e); // Well-lit emerald
          } else {
            const def = BLOCK_BY_ID[v.blockId];
            const hex = def ? rgbToHexNumber(def.rgb) : 0x475569;
            _color.setHex(hex).multiplyScalar(0.32);
          }
        } else {
          const def = BLOCK_BY_ID[v.blockId];
          _color.setHex(def ? rgbToHexNumber(def.rgb) : 0x8b98a8);
        }
        mesh.setColorAt(i, _color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      group.add(mesh);
    };

    const hexOutlinePts = (r: number, y: number): THREE.Vector3[] => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
      }
      return pts;
    };

    const ringRadius = spanXZ * 0.56;
    for (let s = 0; s < 5; s++) {
      const group = sliceGroups[s];
      addBucketMesh(group, buckets[s].solid, shared.solidMat, 'solid');
      addBucketMesh(group, buckets[s].glass, shared.glassMat, 'glass');
      addBucketMesh(group, buckets[s].emissive, shared.emissiveMat, 'emissive');

      const summary = citadel.slices[s as CitadelSliceId];
      const guideY = summary ? summary.minY - baseMinY - 0.5 : 0;
      const ringGeo = new THREE.BufferGeometry().setFromPoints(hexOutlinePts(ringRadius, guideY));
      const ringMat = new THREE.LineBasicMaterial({
        color: s === 4 ? 0xf2ad4e : 0x38bdf8,
        transparent: true,
        opacity: 0.42,
      });
      const ring = new THREE.LineLoop(ringGeo, ringMat);
      ring.visible = explodeAmount > 0.04;
      group.add(ring);
      guideRingsRef.current.push(ring);
    }

    // Build siege defense sightlines connecting the 6 outer corner turrets & outward arcs
    const turretRadius = spanXZ * 0.42;
    const turretY = Math.max(4, spanY * 0.58);
    const keepY = Math.max(8, spanY * 0.85);
    const linePositions: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a0 = (Math.PI / 3) * i;
      const a1 = (Math.PI / 3) * ((i + 1) % 6);
      const tx0 = Math.cos(a0) * turretRadius;
      const tz0 = Math.sin(a0) * turretRadius;
      const tx1 = Math.cos(a1) * turretRadius;
      const tz1 = Math.sin(a1) * turretRadius;

      // Perimeter defense link
      linePositions.push(tx0, turretY, tz0, tx1, turretY, tz1);
      // Cross-fire inward to central keep
      linePositions.push(tx0, turretY, tz0, 0, keepY, 0);
      // Outward radial sightline scan
      linePositions.push(
        tx0,
        turretY,
        tz0,
        Math.cos(a0) * (turretRadius * 1.38),
        1.2,
        Math.sin(a0) * (turretRadius * 1.38)
      );
    }
    const siegeGeo = new THREE.BufferGeometry();
    siegeGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const siegeMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.78,
    });
    const siegeSegs = new THREE.LineSegments(siegeGeo, siegeMat);
    siegeGroup.add(siegeSegs);

    // Outer hexagonal watch perimeter
    const perimGeo = new THREE.BufferGeometry().setFromPoints(
      hexOutlinePts(turretRadius * 1.38, 1.2)
    );
    const perimMat = new THREE.LineBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.55,
    });
    siegeGroup.add(new THREE.LineLoop(perimGeo, perimMat));
    siegeGroup.visible = showSiegeLines;

    // Frame camera neatly with generous breathing room when switching citadel concept
    if (lastCitadelIdRef.current !== citadel.spec.id) {
      lastCitadelIdRef.current = citadel.spec.id;
      const dist = radius * 1.18;
      camera.position.set(dist * 0.78, centerYRef.current + dist * 0.56, dist * 0.78);
      controls.target.set(0, centerYRef.current, 0);
      controls.update();
    }

    // Re-apply exploded offset immediately after rebuild
    const gap = maxSliceGapRef.current * explodeAmount;
    for (let s = 0; s < 5; s++) {
      sliceGroups[s].position.y = s * gap;
    }

    requestRenderRef.current();
  }, [citadel, showHeatmap]);

  // Smooth zero-rebuild Exploded Layer View offset update
  useEffect(() => {
    const sliceGroups = sliceGroupsRef.current;
    if (sliceGroups.length !== 5) return;
    const gap = maxSliceGapRef.current * explodeAmount;
    for (let s = 0; s < 5; s++) {
      sliceGroups[s].position.y = s * gap;
      const ring = guideRingsRef.current[s];
      if (ring) ring.visible = explodeAmount > 0.04;
    }
    const controls = controlsRef.current;
    if (controls) {
      controls.target.y = centerYRef.current + gap * 1.85;
      controls.update();
    }
    requestRenderRef.current();
  }, [explodeAmount]);

  // Toggle Siege Lines visibility without rebuilding voxels
  useEffect(() => {
    if (siegeLinesGroupRef.current) {
      siegeLinesGroupRef.current.visible = showSiegeLines;
      requestRenderRef.current();
    }
  }, [showSiegeLines]);

  const setCameraPreset = (preset: ShowcaseCameraPreset) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const dist = cameraRadiusRef.current * (1.18 + explodeAmount * 0.36);
    const targetY = centerYRef.current + maxSliceGapRef.current * explodeAmount * 2.0;
    controls.target.set(0, targetY, 0);
    if (preset === 'iso') {
      camera.position.set(dist * 0.78, targetY + dist * 0.54, dist * 0.78);
    } else if (preset === 'top') {
      camera.position.set(0.01, targetY + dist * 1.15, 0.01);
    } else if (preset === 'front') {
      camera.position.set(0, targetY + dist * 0.2, dist * 1.05);
    } else if (preset === 'side') {
      camera.position.set(dist * 1.05, targetY + dist * 0.2, 0);
    }
    controls.update();
    requestRenderRef.current();
  };

  const panelBg = lightingCfg.uiDark
    ? 'bg-[#0E1318]/85 border-[#2A3744] text-[#F1F5F8]'
    : 'bg-white/90 border-[#CBD5E1] text-[#0F172A]';
  const btnHover = lightingCfg.uiDark ? 'hover:bg-[#1E2936]' : 'hover:bg-[#E2E8F0]';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0C1118]">
      {/* Live 3D WebGL Canvas */}
      <div
        ref={containerRef}
        className={`w-full h-full ${showConceptArt ? 'invisible' : 'visible'}`}
        aria-label={`Interactive 3D preview of ${citadel.spec.name}`}
      />

      {/* Full Concept Artwork Overlay when toggled */}
      {showConceptArt && conceptArtUrl && (
        <div className="absolute inset-0 bg-[#090D12] flex items-center justify-center p-4 sm:p-8">
          <img
            src={conceptArtUrl}
            alt={citadel.spec.name}
            className="max-w-full max-h-full rounded-xl border border-[#2A3744] shadow-2xl object-contain"
          />
          <button
            type="button"
            onClick={onToggleConceptArt}
            className="absolute bottom-5 right-5 px-4 py-2 text-xs font-semibold bg-[#E59A38] text-[#141008] rounded-lg hover:bg-[#F2AD4E] transition-colors shadow-lg cursor-pointer"
          >
            Back to Interactive 3D
          </button>
        </div>
      )}

      {/* Minimal Top-Left Citadel Readout */}
      <div
        className={`pointer-events-none absolute top-3 left-3 px-3 py-2 rounded-lg border backdrop-blur-sm ${panelBg}`}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-bold text-[#E59A38]">{citadel.spec.code}</span>
          <span className="font-display text-xs sm:text-sm font-semibold leading-tight">
            {citadel.spec.shortName}
          </span>
        </div>
        <div className="mt-0.5 text-[11px] font-mono opacity-75 tabular-nums">
          {citadel.bounds.sizeX}×{citadel.bounds.sizeY}×{citadel.bounds.sizeZ} ·{' '}
          {citadel.simulation.totalBlocks.toLocaleString()} blocks
        </div>
      </div>

      {/* Compact View Switcher (bottom-right on mobile so it never overlaps the top-left badge) */}
      <div
        className={`absolute bottom-3 right-3 sm:bottom-auto sm:top-3 sm:right-3 flex items-center gap-0.5 sm:gap-1 p-1 rounded-lg border backdrop-blur-sm ${panelBg}`}
      >
        {conceptArtUrl && (
          <button
            type="button"
            onClick={onToggleConceptArt}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              showConceptArt
                ? 'bg-[#E59A38] text-[#141008]'
                : btnHover
            }`}
          >
            {showConceptArt ? 'Concept Art' : 'Art'}
          </button>
        )}
        {(['iso', 'top', 'front', 'side'] as const).map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => {
              if (showConceptArt) onToggleConceptArt();
              setCameraPreset(preset);
            }}
            className={`px-2 py-1 text-[11px] font-medium uppercase rounded-md transition-colors cursor-pointer ${btnHover}`}
          >
            {preset}
          </button>
        ))}
        <button
          type="button"
          title="Reset camera"
          aria-label="Reset camera"
          onClick={() => setCameraPreset('iso')}
          className={`p-1 rounded-md transition-colors cursor-pointer ${btnHover}`}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Heatmap Legend when active */}
      {showHeatmap && !showConceptArt && (
        <div className="pointer-events-none absolute top-16 left-3 sm:top-auto sm:bottom-3 sm:left-3 flex items-center gap-3 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-[#0E1318]/90 border border-[#2A3744] text-[10px] sm:text-[11px] text-[#E2E8F0]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]" />
            Lit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]" />
            Spawn Risk
          </span>
        </div>
      )}

      {/* Subtle Orbit Hint */}
      {!showHeatmap && !showConceptArt && (
        <div
          className={`pointer-events-none hidden sm:block absolute bottom-3 left-3 px-2.5 py-1 rounded-md border text-[10px] opacity-75 ${panelBg}`}
        >
          Drag to orbit · Scroll to zoom
        </div>
      )}
    </div>
  );
}
