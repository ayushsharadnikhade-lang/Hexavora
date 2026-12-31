import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
import {
  getBridgeAnchors,
  getVoidWaterfallAnchors,
  HEX_BASE_LOCKED_SPEC,
  HEX_STRUCTURES,
  hexCorners,
  sampleHexPerimeter,
  type HexBaseConfig,
  type HexStructureId,
} from '../mc/hexbase';
import type { LightingPreset } from './VoxelViewport3D';
import { useDeviceTheme } from '../ui/ThemeContext';

export type HexCameraTarget = 'iso' | 'top' | 'side' | 'core' | HexStructureId;

interface HexBaseViewport3DProps {
  config: HexBaseConfig;
  lighting: LightingPreset;
  onChangeLighting: (p: LightingPreset) => void;
  focusTarget: { target: HexCameraTarget; seq: number };
  showQuadrants: boolean;
  viewMode: '3d' | '2d';
  onChangeViewMode: (m: '3d' | '2d') => void;
}

const SCALE = 0.1; // 10 Minecraft blocks = 1 Three.js world unit (500 -> 50 units wide)

const LIGHTING_MAP: Record<
  LightingPreset,
  {
    bg: number;
    hemiSky: number;
    hemiGround: number;
    hemiInt: number;
    keyColor: number;
    keyInt: number;
    rimColor: number;
    rimInt: number;
    uiDark: boolean;
  }
> = {
  day: {
    bg: 0xe6ece8,
    hemiSky: 0xf4f9ff,
    hemiGround: 0x556458,
    hemiInt: 0.72,
    keyColor: 0xfff5e4,
    keyInt: 1.32,
    rimColor: 0xbad4ed,
    rimInt: 0.42,
    uiDark: false,
  },
  sunset: {
    bg: 0xeadcd2,
    hemiSky: 0xffd7b5,
    hemiGround: 0x52454a,
    hemiInt: 0.65,
    keyColor: 0xffae6b,
    keyInt: 1.44,
    rimColor: 0x8ea8d8,
    rimInt: 0.45,
    uiDark: false,
  },
  night: {
    bg: 0x131d27,
    hemiSky: 0x6280a6,
    hemiGround: 0x172029,
    hemiInt: 0.68,
    keyColor: 0xb8d4ff,
    keyInt: 0.96,
    rimColor: 0x4b6e94,
    rimInt: 0.44,
    uiDark: true,
  },
};

function makeHexShape(side: number, holeSide?: number): THREE.Shape {
  const shape = new THREE.Shape();
  const outer = hexCorners(side * SCALE);
  // Note: ExtrudeGeometry is rotated -Math.PI/2 around X, so shape Y maps to -Z
  shape.moveTo(outer[0][0], -outer[0][1]);
  for (let i = 1; i < 6; i++) {
    shape.lineTo(outer[i][0], -outer[i][1]);
  }
  shape.closePath();

  if (holeSide !== undefined && holeSide > 0) {
    const hole = new THREE.Path();
    const inner = hexCorners(holeSide * SCALE);
    hole.moveTo(inner[0][0], -inner[0][1]);
    for (let i = 5; i >= 1; i--) {
      hole.lineTo(inner[i][0], -inner[i][1]);
    }
    hole.closePath();
    shape.holes.push(hole);
  }
  return shape;
}

function makeHexSlab(
  side: number,
  thicknessBlocks: number,
  yBottomBlocks: number,
  material: THREE.Material,
  holeSide?: number
): THREE.Mesh {
  const depth = Math.max(0.08, thicknessBlocks * SCALE);
  const geo = new THREE.ExtrudeGeometry(makeHexShape(side, holeSide), {
    depth,
    bevelEnabled: false,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = yBottomBlocks * SCALE;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildStructureMiniature(
  id: HexStructureId,
  yBlocks: number,
  xBlocks: number,
  zBlocks: number
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(xBlocks * SCALE, yBlocks * SCALE, zBlocks * SCALE);

  const addBox = (
    w: number,
    h: number,
    d: number,
    px: number,
    py: number,
    pz: number,
    color: number,
    opts: { emissive?: number; emissiveIntensity?: number; opacity?: number; roughness?: number } = {}
  ) => {
    const geo = new THREE.BoxGeometry(w * SCALE, h * SCALE, d * SCALE);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.72,
      metalness: 0.08,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      transparent: opts.opacity !== undefined,
      opacity: opts.opacity ?? 1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(px * SCALE, (py + h * 0.5) * SCALE, pz * SCALE);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  switch (id) {
    case 'forge':
      // Deepslate base, brick forge hall, tall chimney, lava hearth glow
      addBox(23, 2, 17, 0, 0, 0, 0x464648);
      addBox(21, 7, 15, 0, 2, 0, 0x966153);
      addBox(23, 2, 17, 0, 9, 0, 0x363638);
      addBox(6, 12, 6, -7, 9, 3, 0x525256);
      addBox(4, 2, 3, -7, 2.5, 4, 0xff7b29, { emissive: 0xff6200, emissiveIntensity: 1.5 });
      addBox(12, 3, 2, 2, 2, 7.2, 0xa2824e);
      break;

    case 'enchant':
      // Tiered amethyst & deepslate Enchanting Tower with End Rod spire
      addBox(15, 2, 15, 0, 0, 0, 0x353038);
      addBox(13, 9, 13, 0, 2, 0, 0x464649);
      addBox(9, 10, 9, 0, 11, 0, 0x8561bf);
      addBox(5, 8, 5, 0, 21, 0, 0xa97da9);
      addBox(3.5, 3, 3.5, 0, 29, 0, 0x76e7f0, { emissive: 0x5dd4e8, emissiveIntensity: 1.6 });
      addBox(1, 5, 1, 0, 32, 0, 0xfffaf0, { emissive: 0xfff4d6, emissiveIntensity: 1.8 });
      break;

    case 'portal':
      // Monumental obsidian & nether_brick portal shrine with glowing purple portal sheet
      addBox(19, 2, 13, 0, 0, 0, 0x353038);
      addBox(15, 2, 9, 0, 2, 0, 0x3a1c22);
      // 4 obelisks
      for (const [ox, oz] of [[-7, -4], [7, -4], [-7, 4], [7, 4]]) {
        addBox(2.2, 9, 2.2, ox, 3, oz, 0x1a1324);
        addBox(2, 2, 2, ox, 12, oz, 0xf09d30, { emissive: 0xff8c1a, emissiveIntensity: 1.3 });
      }
      // Portal frame
      addBox(11, 13, 2, 0, 3, 0, 0x1a1324);
      addBox(7.2, 9.5, 2.3, 0, 4.5, 0, 0xc34ce8, {
        emissive: 0xb026e8,
        emissiveIntensity: 1.9,
        opacity: 0.88,
      });
      addBox(13, 2, 3, 0, 16, 0, 0x621518);
      break;

    case 'storage':
      // Reinforced stone-brick vault hall with spruce roof
      addBox(25, 2, 17, 0, 0, 0, 0x7a797a);
      addBox(23, 7, 15, 0, 2, 0, 0x8d8f8e);
      addBox(25, 2, 17, 0, 9, 0, 0x725430);
      addBox(21, 2, 13, 0, 11, 0, 0x464649);
      addBox(6, 4.5, 2, 0, 2, 7.2, 0xe8c980, { emissive: 0x9e7d3c, emissiveIntensity: 0.4 });
      break;

    case 'smelter':
      // Industrial copper smelter with dual brick chimneys
      addBox(23, 2, 17, 0, 0, 0, 0x505052);
      addBox(21, 7, 15, 0, 2, 0, 0xc06b4f);
      addBox(23, 2, 17, 0, 9, 0, 0x484849);
      addBox(5, 13, 5, -7, 9, -4, 0x966153);
      addBox(5, 13, 5, 7, 9, -4, 0x966153);
      addBox(3, 1.5, 3, -7, 22, -4, 0xffaa44, { emissive: 0xff8800, emissiveIntensity: 1.5 });
      addBox(3, 1.5, 3, 7, 22, -4, 0xffaa44, { emissive: 0xff8800, emissiveIntensity: 1.5 });
      break;

    case 'elytra':
      // Southwest End Gate anchored inside SW outer wall with runway shooting perpendicular over the void
      group.rotation.y = -Math.PI / 3;
      addBox(16, 2, 16, 0, 0, 0, 0xdbe0a2);
      addBox(10, 2, 42, 0, 1, 24, 0xa97da9);
      addBox(3.8, 2.2, 42, 0, 1, 24, 0x9be7ef, { emissive: 0x6cd8e8, emissiveIntensity: 1.4 });
      // Gate arch sitting just inside the SW outer wall
      addBox(2.2, 12, 2.2, -5.2, 2, 7.5, 0xa97da9);
      addBox(2.2, 12, 2.2, 5.2, 2, 7.5, 0xa97da9);
      addBox(12.6, 2.4, 2.4, 0, 13, 7.5, 0x1a1324);
      // Runway edge End Rods extending out over the void
      for (let rz = 16; rz <= 44; rz += 7) {
        addBox(0.9, 3, 0.9, -4.6, 3, rz, 0xfffaf0, { emissive: 0xfff4d6, emissiveIntensity: 1.8 });
        addBox(0.9, 3, 0.9, 4.6, 3, rz, 0xfffaf0, { emissive: 0xfff4d6, emissiveIntensity: 1.8 });
      }
      break;
  }

  return group;
}

function disposeGroup(root: THREE.Group) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose());
    }
  });
}

function drawBlueprint2D(
  canvas: HTMLCanvasElement,
  config: HexBaseConfig,
  showQuadrants: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Clean drafting-slate background
  ctx.fillStyle = '#18222B';
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const pxPerBlock = Math.min(w, h) / 610;
  const tx = (x: number) => cx + x * pxPerBlock;
  const ty = (z: number) => cy + z * pxPerBlock;

  const traceHex = (side: number) => {
    const pts = hexCorners(side);
    ctx.beginPath();
    ctx.moveTo(tx(pts[0][0]), ty(pts[0][1]));
    for (let i = 1; i < 6; i++) ctx.lineTo(tx(pts[i][0]), ty(pts[i][1]));
    ctx.closePath();
  };

  // Faint drafting grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let gx = -280; gx <= 280; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(tx(gx), 0);
    ctx.lineTo(tx(gx), h);
    ctx.stroke();
  }
  for (let gz = -240; gz <= 240; gz += 40) {
    ctx.beginPath();
    ctx.moveTo(0, ty(gz));
    ctx.lineTo(w, ty(gz));
    ctx.stroke();
  }

  // Outer 250 ring (Y-1)
  traceHex(HEX_BASE_LOCKED_SPEC.outerSide);
  ctx.fillStyle = '#535B61';
  ctx.fill();
  ctx.strokeStyle = '#9BA8B0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Outer glowing canal (s=201..212)
  if (config.includeCanalsAndWaterfalls) {
    traceHex(HEX_BASE_LOCKED_SPEC.outerCanalEnd);
    ctx.fillStyle = '#1EB8C8';
    ctx.fill();
  }

  // Middle 200 ring (Y+6)
  traceHex(HEX_BASE_LOCKED_SPEC.middleSide);
  ctx.fillStyle = '#737B7F';
  ctx.fill();
  ctx.strokeStyle = '#BCC5C9';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner glowing canal (s=161..172)
  if (config.includeCanalsAndWaterfalls) {
    traceHex(HEX_BASE_LOCKED_SPEC.innerCanalEnd);
    ctx.fillStyle = '#25CEE0';
    ctx.fill();
  }

  // Inner Core 160 moss sanctuary (Y+13)
  traceHex(HEX_BASE_LOCKED_SPEC.innerSide);
  ctx.fillStyle = '#596D2D';
  ctx.fill();
  ctx.strokeStyle = '#95B552';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 12 stepped radial bridges
  if (config.includeBridges) {
    ctx.strokeStyle = '#C9CFD1';
    ctx.lineWidth = Math.max(4, 6 * pxPerBlock);
    for (const br of getBridgeAnchors()) {
      ctx.beginPath();
      ctx.moveTo(tx(br.x1), ty(br.z1));
      ctx.lineTo(tx(br.x2), ty(br.z2));
      ctx.stroke();
    }
  }

  // 36 planters on Middle ring (s=185)
  if (config.includePlanters) {
    const planters = sampleHexPerimeter(HEX_BASE_LOCKED_SPEC.planterRingSide, 36);
    for (const p of planters) {
      ctx.fillStyle = '#8F603B';
      ctx.strokeStyle = '#D0D6D4';
      ctx.lineWidth = 1;
      const sz = Math.max(4, 5.5 * pxPerBlock);
      ctx.fillRect(tx(p.x) - sz * 0.5, ty(p.z) - sz * 0.5, sz, sz);
      ctx.strokeRect(tx(p.x) - sz * 0.5, ty(p.z) - sz * 0.5, sz, sz);
    }
  }

  // 6 watchtowers
  if (config.includeWallsAndTowers) {
    for (const [vx, vz] of hexCorners(HEX_BASE_LOCKED_SPEC.outerSide - 6)) {
      ctx.fillStyle = '#2D3136';
      ctx.strokeStyle = '#7CE7F2';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx(vx), ty(vz), Math.max(4, 7 * pxPerBlock), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 12 falling void waterfalls
  if (config.includeCanalsAndWaterfalls) {
    for (const wf of getVoidWaterfallAnchors()) {
      ctx.strokeStyle = '#40E4F5';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tx(wf.x), ty(wf.z));
      ctx.lineTo(tx(wf.x + wf.nx * 18), ty(wf.z + wf.nz * 18));
      ctx.stroke();
    }
  }

  // Quadrant wave overlay (NW -> NE -> SW -> SE)
  if (showQuadrants) {
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.72)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx(0), 0);
    ctx.lineTo(tx(0), h);
    ctx.moveTo(0, ty(0));
    ctx.lineTo(w, ty(0));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillStyle = '#FFE082';
    ctx.fillText('WAVE 1 · NW', 16, 24);
    ctx.fillText('WAVE 2 · NE', w - 98, 24);
    ctx.fillText('WAVE 3 · SW', 16, h - 14);
    ctx.fillText('WAVE 4 · SE', w - 98, h - 14);
  }

  // 6 Phase-1 Special Structure pins
  for (const s of HEX_STRUCTURES) {
    if (!config.enabledStructures[s.id]) continue;
    const sx = tx(s.x);
    const sy = ty(s.z);
    ctx.fillStyle = s.accentHex;
    ctx.strokeStyle = '#0E151B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(s.shortName, sx, sy - 11);
    ctx.textAlign = 'start';
  }

  // Center sanctuary label
  ctx.textAlign = 'center';
  ctx.fillStyle = '#EAF5D5';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('INNER CORE 160 (Y+13)', cx, cy - 4);
  ctx.fillStyle = '#C7DF9F';
  ctx.font = '11px ui-monospace, monospace';
  ctx.fillText('Open Lush Moss Sanctuary', cx, cy + 12);
  ctx.textAlign = 'start';
}

export function HexBaseViewport3D({
  config,
  lighting,
  onChangeLighting,
  focusTarget,
  showQuadrants,
  viewMode,
  onChangeViewMode,
}: HexBaseViewport3DProps) {
  const { profile: themeProfile } = useDeviceTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvas2DRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const baseGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const lightsRef = useRef<{
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
  } | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    rendererRef.current = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, themeProfile.maxPixelRatio));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    renderer.shadowMap.enabled = themeProfile.enableShadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(LIGHTING_MAP[lighting].bg);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    sceneRef.current = scene;

    const initAspect = (container.clientWidth || 800) / Math.max(1, container.clientHeight || 600);
    const camera = new THREE.PerspectiveCamera(38, initAspect, 0.5, 500);
    const initBoost = initAspect < 1 ? Math.min(1.8, 1.1 / Math.max(0.5, initAspect)) : 1;
    camera.position.set(42 * initBoost, 34 * initBoost, 46 * initBoost);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 8;
    controls.maxDistance = 140;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.target.set(0, 0.4, 0);
    controls.update();
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight(0xf4f9ff, 0x556458, 0.72);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e4, 1.32);
    key.position.set(36, 48, 28);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 5;
    key.shadow.camera.far = 160;
    const d = 40;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xbad4ed, 0.42);
    rim.position.set(-34, 18, -32);
    scene.add(rim);

    lightsRef.current = { hemi, key, rim };

    const baseGroup = new THREE.Group();
    scene.add(baseGroup);
    baseGroupRef.current = baseGroup;

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    let resizeRaf = 0;
    const onResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w <= 0 || h <= 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      controls.dispose();
      disposeGroup(baseGroup);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update lighting preset & real device-tier DPR/shadow scaling
  useEffect(() => {
    const renderer = rendererRef.current;
    if (renderer) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, themeProfile.maxPixelRatio));
      renderer.shadowMap.enabled = themeProfile.enableShadows;
      renderer.shadowMap.needsUpdate = true;
    }
    const scene = sceneRef.current;
    const lights = lightsRef.current;
    if (!scene || !lights) return;
    const cfg = LIGHTING_MAP[lighting];
    const resolvedBg =
      themeProfile.id === 'blueprint' && lighting === 'day'
        ? '#EAE6DC'
        : themeProfile.id === 'glass' && lighting === 'night'
        ? '#0A1020'
        : themeProfile.id === 'command' && lighting === 'night'
        ? '#0F131A'
        : cfg.bg;
    scene.background = new THREE.Color(resolvedBg);
    lights.hemi.color.setHex(cfg.hemiSky);
    lights.hemi.groundColor.setHex(cfg.hemiGround);
    lights.hemi.intensity = cfg.hemiInt;
    lights.key.color.setHex(cfg.keyColor);
    lights.key.intensity = cfg.keyInt;
    lights.rim.color.setHex(cfg.rimColor);
    lights.rim.intensity = cfg.rimInt;
  }, [lighting, themeProfile.id, themeProfile.maxPixelRatio, themeProfile.enableShadows]);

  const prevTierRef = useRef(themeProfile.id);
  useEffect(() => {
    const prevTier = prevTierRef.current;
    prevTierRef.current = themeProfile.id;
    if (themeProfile.id === 'blueprint' && lighting !== 'day') {
      onChangeLighting('day');
    } else if (prevTier === 'blueprint' && themeProfile.id !== 'blueprint' && lighting === 'day') {
      onChangeLighting('night');
    }
  }, [themeProfile.id]);

  // Rebuild 3-tier concentric HexBase geometry whenever toggles change
  useEffect(() => {
    const root = baseGroupRef.current;
    if (!root) return;
    disposeGroup(root);
    root.clear();

    const {
      outerSide,
      outerSurfaceY,
      middleSide,
      middleSurfaceY,
      innerSide,
      innerSurfaceY,
      outerCanalEnd,
      outerCanalStart,
      innerCanalEnd,
      innerCanalStart,
      planterRingSide,
      planterCount,
    } = HEX_BASE_LOCKED_SPEC;

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7d807f, roughness: 0.86 });
    const deepslateMat = new THREE.MeshStandardMaterial({ color: 0x4b4d52, roughness: 0.88 });
    const deepslateBrickMat = new THREE.MeshStandardMaterial({ color: 0x3f4145, roughness: 0.82 });
    const outerDeckMat = new THREE.MeshStandardMaterial({ color: 0x6f7578, roughness: 0.8 });
    const middleDeckMat = new THREE.MeshStandardMaterial({ color: 0x899092, roughness: 0.78 });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x5d7631, roughness: 0.92 });
    const seaLanternMat = new THREE.MeshStandardMaterial({
      color: 0xaef1f0,
      emissive: 0x5adbe8,
      emissiveIntensity: 1.45,
      roughness: 0.3,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x20bfd4,
      emissive: 0x0b7386,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.78,
      roughness: 0.14,
      metalness: 0.1,
    });

    // 1. Tapered 16-block-deep 3D cliff underside
    if (config.includeCliffUnderside) {
      root.add(makeHexSlab(outerSide, 4, outerSurfaceY - 4, stoneMat));
      root.add(makeHexSlab(outerSide - 6, 5, outerSurfaceY - 9, deepslateMat));
      root.add(makeHexSlab(outerSide - 18, 4, outerSurfaceY - 13, deepslateBrickMat));
      root.add(makeHexSlab(outerSide - 34, 3, outerSurfaceY - 16, deepslateMat));
    } else {
      root.add(makeHexSlab(outerSide, 2, outerSurfaceY - 2, stoneMat));
    }

    // 2. Outer 250 ring (Y-1)
    root.add(makeHexSlab(outerSide, 1.1, outerSurfaceY, outerDeckMat));

    // 3. Outer glowing canal (s=201..212 at Y-1)
    if (config.includeCanalsAndWaterfalls) {
      root.add(makeHexSlab(outerCanalEnd, 0.5, outerSurfaceY + 0.5, seaLanternMat, outerCanalStart));
      root.add(makeHexSlab(outerCanalEnd, 1.2, outerSurfaceY + 0.6, waterMat, outerCanalStart));
    }

    // 4. Middle 200 ring (Y+6)
    root.add(makeHexSlab(middleSide, middleSurfaceY - outerSurfaceY, outerSurfaceY, deepslateBrickMat));
    root.add(makeHexSlab(middleSide, 1.1, middleSurfaceY, middleDeckMat));

    // 5. Inner glowing canal (s=161..172 at Y+6)
    if (config.includeCanalsAndWaterfalls) {
      root.add(makeHexSlab(innerCanalEnd, 0.5, middleSurfaceY + 0.5, seaLanternMat, innerCanalStart));
      root.add(makeHexSlab(innerCanalEnd, 1.2, middleSurfaceY + 0.6, waterMat, innerCanalStart));
    }

    // 6. Inner Core 160 lush moss sanctuary (Y+13)
    root.add(makeHexSlab(innerSide, innerSurfaceY - middleSurfaceY, middleSurfaceY, stoneMat));
    root.add(makeHexSlab(innerSide, 1.2, innerSurfaceY, mossMat));

    // 7. Fortified outer perimeter walls + 6 corner watchtowers
    if (config.includeWallsAndTowers) {
      const corners = hexCorners(outerSide - 6);
      const wallH = 6;
      const towerGeo = new THREE.BoxGeometry(1.1, 1.8, 1.1);
      const capGeo = new THREE.BoxGeometry(1.4, 0.35, 1.4);
      const lanternGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
      for (let i = 0; i < 6; i++) {
        const [ax, az] = corners[i];
        const [bx, bz] = corners[(i + 1) % 6];
        // Wall segment between corners
        const dx = (bx - ax) * SCALE;
        const dz = (bz - az) * SCALE;
        const len = Math.hypot(dx, dz);
        const wallGeo = new THREE.BoxGeometry(len, wallH * SCALE, 0.45);
        const wall = new THREE.Mesh(wallGeo, deepslateBrickMat);
        wall.position.set(((ax + bx) * 0.5) * SCALE, (outerSurfaceY + wallH * 0.5) * SCALE, ((az + bz) * 0.5) * SCALE);
        wall.rotation.y = -Math.atan2(dz, dx);
        wall.castShadow = true;
        wall.receiveShadow = true;
        root.add(wall);

        // Corner watchtower
        const tower = new THREE.Mesh(towerGeo, deepslateBrickMat);
        tower.position.set(ax * SCALE, (outerSurfaceY + 9) * SCALE, az * SCALE);
        tower.castShadow = true;
        root.add(tower);

        const cap = new THREE.Mesh(capGeo, middleDeckMat);
        cap.position.set(ax * SCALE, (outerSurfaceY + 18.5) * SCALE, az * SCALE);
        root.add(cap);

        const lantern = new THREE.Mesh(lanternGeo, seaLanternMat);
        lantern.position.set(ax * SCALE, (outerSurfaceY + 21.5) * SCALE, az * SCALE);
        root.add(lantern);
      }
    }

    // 8. 36 evenly spaced 5x5 stone-bordered dirt planters strictly on Middle 200 ring (s=185)
    if (config.includePlanters) {
      const planters = sampleHexPerimeter(planterRingSide, planterCount);
      const rimMat = new THREE.MeshStandardMaterial({ color: 0xb7bfbe, roughness: 0.85 });
      const dirtMat = new THREE.MeshStandardMaterial({ color: 0x7c5334, roughness: 0.95 });
      const rimGeo = new THREE.BoxGeometry(0.65, 0.25, 0.65);
      const dirtGeo = new THREE.BoxGeometry(0.42, 0.3, 0.42);
      const rims = new THREE.InstancedMesh(rimGeo, rimMat, planters.length);
      const dirts = new THREE.InstancedMesh(dirtGeo, dirtMat, planters.length);
      const m = new THREE.Matrix4();
      planters.forEach((p, idx) => {
        m.makeTranslation(p.x * SCALE, (middleSurfaceY + 1.1) * SCALE, p.z * SCALE);
        rims.setMatrixAt(idx, m);
        dirts.setMatrixAt(idx, m);
      });
      rims.instanceMatrix.needsUpdate = true;
      dirts.instanceMatrix.needsUpdate = true;
      root.add(rims, dirts);
    }

    // 9. 12 stepped radial bridges
    if (config.includeBridges) {
      const bridges = getBridgeAnchors();
      const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xc2c8c6, roughness: 0.78 });
      for (const br of bridges) {
        const dx = (br.x2 - br.x1) * SCALE;
        const dz = (br.z2 - br.z1) * SCALE;
        const dy = (br.yLow - br.yHigh) * SCALE;
        const len = Math.hypot(dx, dz, dy);
        const geo = new THREE.BoxGeometry(len, 0.18, 0.7);
        const mesh = new THREE.Mesh(geo, bridgeMat);
        mesh.position.set(
          ((br.x1 + br.x2) * 0.5) * SCALE,
          ((br.yHigh + br.yLow) * 0.5 + 1.2) * SCALE,
          ((br.z1 + br.z2) * 0.5) * SCALE
        );
        mesh.rotation.y = -Math.atan2(dz, dx);
        mesh.rotation.z = Math.atan2(dy, Math.hypot(dx, dz));
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        root.add(mesh);
      }
    }

    // 10. 12 tier-to-tier waterfalls + 12 falling void waterfalls
    if (config.includeCanalsAndWaterfalls) {
      const fallMat = new THREE.MeshStandardMaterial({
        color: 0x35d6ea,
        emissive: 0x169db2,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.82,
        roughness: 0.15,
      });

      const voidFalls = getVoidWaterfallAnchors();
      const voidGeo = new THREE.BoxGeometry(0.45, 7.5, 0.45);
      const lipGeo = new THREE.BoxGeometry(0.55, 0.16, 0.55);
      for (const wf of voidFalls) {
        const lip = new THREE.Mesh(lipGeo, fallMat);
        lip.position.set(
          (wf.x + wf.nx * 0.4) * SCALE,
          (outerSurfaceY + 0.9) * SCALE,
          (wf.z + wf.nz * 0.4) * SCALE
        );
        root.add(lip);

        const mesh = new THREE.Mesh(voidGeo, fallMat);
        mesh.position.set(
          (wf.x + wf.nx * 1.2) * SCALE,
          (outerSurfaceY - 36.2) * SCALE,
          (wf.z + wf.nz * 1.2) * SCALE
        );
        root.add(mesh);
      }

      const innerFalls = sampleHexPerimeter(innerSide, 6);
      const midFalls = sampleHexPerimeter(middleSide, 6);
      const tierGeo = new THREE.BoxGeometry(0.45, 0.9, 0.45);
      for (const tf of innerFalls) {
        const mesh = new THREE.Mesh(tierGeo, fallMat);
        mesh.position.set(tf.x * SCALE, (middleSurfaceY + 4) * SCALE, tf.z * SCALE);
        root.add(mesh);
      }
      for (const tf of midFalls) {
        const mesh = new THREE.Mesh(tierGeo, fallMat);
        mesh.position.set(tf.x * SCALE, (outerSurfaceY + 4) * SCALE, tf.z * SCALE);
        root.add(mesh);
      }
    }

    // 11. Quadrant wave lines (NW / NE / SW / SE) overlay
    if (showQuadrants) {
      const lineMat = new THREE.MeshBasicMaterial({
        color: 0xffd54f,
        transparent: true,
        opacity: 0.82,
      });
      const yLine = (innerSurfaceY + 2.5) * SCALE;
      const nsBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 52), lineMat);
      nsBar.position.set(0, yLine, 0);
      const ewBar = new THREE.Mesh(new THREE.BoxGeometry(58, 0.12, 0.22), lineMat);
      ewBar.position.set(0, yLine, 0);
      root.add(nsBar, ewBar);
    }

    // 12. Six Phase-1 Special Structures (Outer 250 ring, s=230)
    for (const s of HEX_STRUCTURES) {
      if (!config.enabledStructures[s.id]) continue;
      root.add(buildStructureMiniature(s.id, s.yOffset + 1, s.x, s.z));
    }
  }, [config, showQuadrants]);

  // Camera focus transitions
  useEffect(() => {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    const boost = cam.aspect < 1 ? Math.min(1.8, 1.1 / Math.max(0.5, cam.aspect)) : 1;
    const t = focusTarget.target;
    if (t === 'iso') {
      cam.position.set(42 * boost, 34 * boost, 46 * boost);
      controls.target.set(0, 0.4, 0);
    } else if (t === 'top') {
      cam.position.set(0, 68 * boost, 0.01);
      controls.target.set(0, 0.5, 0);
    } else if (t === 'side') {
      cam.position.set(0, 6 * boost, 62 * boost);
      controls.target.set(0, 0.2, 0);
    } else if (t === 'core') {
      cam.position.set(16 * boost, 14 * boost, 18 * boost);
      controls.target.set(0, 1.3, 0);
    } else {
      const spec = HEX_STRUCTURES.find((s) => s.id === t);
      if (spec) {
        const sx = spec.x * SCALE;
        const sz = spec.z * SCALE;
        cam.position.set(sx + (spec.x >= 0 ? 11 : -11), 8.5, sz + 11);
        controls.target.set(sx, 0.6, sz);
      }
    }
    controls.update();
  }, [focusTarget]);

  // Redraw 2D blueprint radar when needed
  useEffect(() => {
    if (viewMode !== '2d' || !canvas2DRef.current) return;
    drawBlueprint2D(canvas2DRef.current, config, showQuadrants);
  }, [viewMode, config, showQuadrants]);

  const isDarkUi = lighting === 'night' || viewMode === '2d';

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#0F151B]">
      {/* 3D WebGL canvas host */}
      <div
        ref={containerRef}
        className={`w-full h-full ${viewMode === '2d' ? 'hidden' : 'block'}`}
        aria-label="Interactive 3D Hexagonal Mega-Base preview"
      />

      {/* 2D Top-Down Blueprint Radar */}
      {viewMode === '2d' && (
        <div className="w-full h-full flex items-center justify-center bg-[#0F151B] p-4">
          <canvas
            ref={canvas2DRef}
            width={760}
            height={660}
            className="max-w-full max-h-full rounded-lg border border-[#26323D] shadow-lg"
          />
        </div>
      )}

      {webglError && viewMode === '3d' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0F151B] text-sm text-[#97A8B8] p-6 text-center">
          3D preview unavailable in this browser. Switch to <strong className="text-[#F1F5F8]">2D Radar</strong> below to inspect the layout.
        </div>
      )}

      {/* Top-left compact spec readout */}
      <div
        className={`pointer-events-none absolute top-3 left-3 px-2.5 py-1.5 rounded-md text-[11px] sm:text-xs font-mono tabular-nums border ${
          isDarkUi
            ? 'bg-[#12181E]/90 border-[#26323D] text-[#E8F1F5]'
            : 'bg-white/90 border-[#D3DCD5] text-[#18201B]'
        }`}
      >
        <span>500×433</span>
        <span aria-hidden="true" className="mx-1.5 opacity-45">
          ·
        </span>
        <span>3 tiers (250/200/160)</span>
        <span aria-hidden="true" className="mx-1.5 opacity-45">
          ·
        </span>
        <span>{config.includePlanters ? '36' : '0'} planters</span>
      </div>

      {/* Bottom studio toolbar (wraps cleanly on narrow screens) */}
      <div className="pointer-events-none absolute bottom-3 inset-x-3 z-20 flex justify-center">
      <div
        role="toolbar"
        aria-label="Hex Base viewport controls"
        className="pointer-events-auto flex flex-wrap justify-center items-center gap-1 px-2 py-1.5 rounded-lg bg-[#12181E]/95 border border-[#26323D] shadow-lg max-w-full"
      >
        <div className="flex items-center bg-[#0B0F13] rounded-md p-0.5 shrink-0">
          {(['3d', '2d'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeViewMode(m)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === m ? 'bg-[#212B35] text-[#F1F5F8]' : 'text-[#8FA2B5] hover:text-white'
              }`}
            >
              {m === '3d' ? '3D View' : '2D Radar'}
            </button>
          ))}
        </div>

        {viewMode === '3d' && (
          <>
            {(['iso', 'top', 'side', 'core'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  const cam = cameraRef.current;
                  const controls = controlsRef.current;
                  if (!cam || !controls) return;
                  const boost = cam.aspect < 1 ? Math.min(1.8, 1.1 / Math.max(0.5, cam.aspect)) : 1;
                  if (preset === 'iso') {
                    cam.position.set(42 * boost, 34 * boost, 46 * boost);
                    controls.target.set(0, 0.4, 0);
                  } else if (preset === 'top') {
                    cam.position.set(0, 68 * boost, 0.01);
                    controls.target.set(0, 0.5, 0);
                  } else if (preset === 'side') {
                    cam.position.set(0, 6 * boost, 62 * boost);
                    controls.target.set(0, 0.2, 0);
                  } else {
                    cam.position.set(16 * boost, 14 * boost, 18 * boost);
                    controls.target.set(0, 1.3, 0);
                  }
                  controls.update();
                }}
                className="px-2 py-1 text-xs font-medium text-[#97A8B8] hover:text-[#F1F5F8] hover:bg-[#1B242D] rounded capitalize cursor-pointer whitespace-nowrap shrink-0"
              >
                {preset}
              </button>
            ))}

            <button
              type="button"
              aria-label="Reset hex camera"
              onClick={() => {
                if (!cameraRef.current || !controlsRef.current) return;
                const boost =
                  cameraRef.current.aspect < 1
                    ? Math.min(1.8, 1.1 / Math.max(0.5, cameraRef.current.aspect))
                    : 1;
                cameraRef.current.position.set(42 * boost, 34 * boost, 46 * boost);
                controlsRef.current.target.set(0, 0.4, 0);
                controlsRef.current.update();
              }}
              className="p-1 text-[#97A8B8] hover:text-white hover:bg-[#1B242D] rounded cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <span aria-hidden="true" className="w-px h-4 bg-[#26323D] mx-0.5 shrink-0" />

            {(['day', 'sunset', 'night'] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={lighting === p}
                onClick={() => onChangeLighting(p)}
                className={`px-2 py-1 text-xs font-medium rounded capitalize cursor-pointer whitespace-nowrap shrink-0 ${
                  lighting === p
                    ? 'bg-[#E59A38]/20 text-[#F2AD4E]'
                    : 'text-[#97A8B8] hover:text-[#F1F5F8] hover:bg-[#1B242D]'
                }`}
              >
                {p}
              </button>
            ))}
          </>
        )}
      </div>
      </div>
    </div>
  );
}
