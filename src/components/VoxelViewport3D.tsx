import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { BLOCK_BY_ID, CATEGORY_LABELS } from '../mc/palette';
import { extractSurfaceVoxels, type VoxelGrid } from '../mc/voxelizer';
import { useDeviceTheme } from '../ui/ThemeContext';

export type CameraPreset = 'iso' | 'front' | 'back' | 'top' | 'side';
export type LightingPreset = 'day' | 'sunset' | 'night';

interface VoxelMeta {
  x: number;
  y: number;
  z: number;
  blockId: string;
  px: number;
  py: number;
  pz: number;
  step: number;
}

interface InspectedVoxel {
  x: number;
  y: number;
  z: number;
  blockId: string;
  name: string;
  categoryLabel: string;
  hex: string;
  badge?: string;
  pinned: boolean;
}

interface VoxelViewport3DProps {
  grid: VoxelGrid;
  showGridFloor: boolean;
  onToggleGridFloor: () => void;
  viewMode: '3d' | '2d';
  onChangeViewMode: (mode: '3d' | '2d') => void;
  maxLayer: number;
  onChangeMaxLayer: (layer: number) => void;
  requestedLighting?: { preset: LightingPreset; seq: number };
  children2D?: React.ReactNode;
}

const LIGHTING_CONFIGS: Record<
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
    exposure: number;
    label: string;
    uiDark: boolean;
  }
> = {
  day: {
    bg: 0xe6ece8,
    hemiSky: 0xf4f9ff,
    hemiGround: 0x5c685d,
    hemiInt: 0.68,
    keyColor: 0xfff4e2,
    keyInt: 1.28,
    rimColor: 0xc2d8ee,
    rimInt: 0.36,
    exposure: 0.96,
    label: 'Day',
    uiDark: false,
  },
  sunset: {
    bg: 0xeadcd2,
    hemiSky: 0xffd7b5,
    hemiGround: 0x52454a,
    hemiInt: 0.62,
    keyColor: 0xffad69,
    keyInt: 1.42,
    rimColor: 0x8ea8d8,
    rimInt: 0.45,
    exposure: 0.94,
    label: 'Sunset',
    uiDark: false,
  },
  night: {
    bg: 0x0f151b,
    hemiSky: 0x7392b8,
    hemiGround: 0x172028,
    hemiInt: 0.78,
    keyColor: 0xffe4bf,
    keyInt: 1.24,
    rimColor: 0x5c8ab8,
    rimInt: 0.52,
    exposure: 1.0,
    label: 'Obsidian',
    uiDark: true,
  },
};

const STUDIO_BG = 0xe6ece8;

const _matrix = new THREE.Matrix4();
const _color = new THREE.Color();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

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

/**
 * Generates a subtle procedural Minecraft-style block face albedo texture
 * with gentle micro-grain and a crisp hairline bevel edge so adjacent blocks
 * read distinctly under studio lighting without external image files.
 */
function createVoxelFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Subtle 16x16 pixel-art micro-noise like vanilla Minecraft blocks
    const step = size / 16;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const hash = ((x * 73 + y * 151 + x * y * 31) % 13) - 6;
        const val = 247 + hash;
        ctx.fillStyle = `rgb(${val},${val},${val})`;
        ctx.fillRect(x * step, y * step, step, step);
      }
    }

    // Crisp inner bevel frame
    ctx.strokeStyle = 'rgba(0,0,0,0.09)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2.5, size - 2.5);
    ctx.lineTo(2.5, 2.5);
    ctx.lineTo(size - 2.5, 2.5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial ground contact shadow texture beneath the structure base. */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.5
    );
    grad.addColorStop(0, 'rgba(24, 32, 27, 0.28)');
    grad.addColorStop(0.6, 'rgba(24, 32, 27, 0.11)');
    grad.addColorStop(1, 'rgba(24, 32, 27, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Subtle architectural grass/stone drafting grid floor texture. */
function createBuildPlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#DAE2DC';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(47, 74, 58, 0.12)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      const p = (i * size) / 8;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(47, 74, 58, 0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function VoxelViewport3D({
  grid,
  showGridFloor,
  onToggleGridFloor,
  viewMode,
  onChangeViewMode,
  maxLayer,
  onChangeMaxLayer,
  requestedLighting,
  children2D,
}: VoxelViewport3DProps) {
  const { profile: themeProfile } = useDeviceTheme();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>(
    themeProfile.id === 'blueprint' ? 'day' : 'night'
  );
  const [previewSampled, setPreviewSampled] = useState(false);
  const [showBounds, setShowBounds] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [isPlayingLayers, setIsPlayingLayers] = useState(false);
  const [inspectedVoxel, setInspectedVoxel] = useState<InspectedVoxel | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [snapshotSaved, setSnapshotSaved] = useState(false);
  const [softwareRenderMode, setSoftwareRenderMode] = useState(false);

  const pinnedRef = useRef<InspectedVoxel | null>(null);
  const maxLayerRef = useRef<number>(maxLayer);
  maxLayerRef.current = maxLayer;

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    renderer: THREE.WebGLRenderer;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    voxelGroup: THREE.Group;
    gridFloor: THREE.Mesh;
    shadowPlane: THREE.Mesh;
    hoverBox: THREE.LineSegments;
    selectBox: THREE.LineSegments;
    boundsGroup: THREE.Group;
    boundsLine: THREE.LineSegments;
    frontMarker: THREE.Line;
    voxelGeo: THREE.BoxGeometry;
    rodShaftGeo: THREE.BoxGeometry;
    rodBaseGeo: THREE.BoxGeometry;
    barsGeo: THREE.BoxGeometry;
    voxelMat: THREE.MeshStandardMaterial;
    emissiveMat: THREE.MeshBasicMaterial;
    rodShaftMat: THREE.MeshBasicMaterial;
    rodBaseMat: THREE.MeshStandardMaterial;
    glassMat: THREE.MeshStandardMaterial;
    waterMat: THREE.MeshStandardMaterial;
    barsMat: THREE.MeshStandardMaterial;
    instancedMesh: THREE.InstancedMesh | null;
    emissiveMesh: THREE.InstancedMesh | null;
    rodShaftMesh: THREE.InstancedMesh | null;
    rodBaseMesh: THREE.InstancedMesh | null;
    glassMesh: THREE.InstancedMesh | null;
    waterMesh: THREE.InstancedMesh | null;
    barsMesh: THREE.InstancedMesh | null;
    pickTargets: Array<{ mesh: THREE.InstancedMesh; data: VoxelMeta[] }>;
    isSoftwareGl: boolean;
    requestRender: () => void;
    fitCamera: (preset: CameraPreset, instant?: boolean) => void;
    captureSnapshot: () => void;
    dispose: () => void;
  } | null>(null);

  const gridRef = useRef<VoxelGrid>(grid);
  gridRef.current = grid;

  const resolveVoxelMeta = useCallback((meta: VoxelMeta, pinned: boolean): InspectedVoxel => {
    const block = BLOCK_BY_ID[meta.blockId];
    const badge =
      meta.blockId === 'minecraft:water'
        ? 'Liquid'
        : block?.shape === 'glass'
          ? 'Glass'
          : block?.shape === 'rod'
            ? 'Light Rod'
            : block?.shape === 'bars'
              ? 'Bars'
              : block?.emissive
                ? 'Emissive'
                : undefined;
    return {
      x: meta.x,
      y: meta.y + 1,
      z: meta.z,
      blockId: meta.blockId,
      name: block?.name ?? meta.blockId.replace(/^minecraft:/, '').replace(/_/g, ' '),
      categoryLabel: block ? CATEGORY_LABELS[block.category] : 'Block',
      hex: block?.hex ?? '#888888',
      badge,
      pinned,
    };
  }, []);

  // Mount Three.js scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    setSoftwareRenderMode(isSoftwareGl);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('3D preview is unavailable in this browser. Use 2D Blueprint mode instead.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(STUDIO_BG, 1);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('data-testid', 'voxel-canvas');
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D Minecraft structure preview');
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context was interrupted. Switch to 2D Blueprint or reload.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(STUDIO_BG);
    scene.fog = new THREE.Fog(STUDIO_BG, 220, 620);

    // Studio PBR environment map (low intensity so matte voxels keep rich Minecraft saturation)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.22;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 2400);
    camera.position.set(36, 26, 42);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.6;
    controls.minDistance = 4;
    controls.maxDistance = 900;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(0, 10, 0);

    // Balanced warm/cool three-point daylight rig calibrated for vibrant voxel color accuracy
    const hemiLight = new THREE.HemisphereLight(0xf4f9ff, 0x5c685d, 0.68);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 1.28);
    keyLight.position.set(42, 68, 48);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 200;
    keyLight.shadow.camera.left = -45;
    keyLight.shadow.camera.right = 45;
    keyLight.shadow.camera.top = 45;
    keyLight.shadow.camera.bottom = -45;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc2d8ee, 0.36);
    rimLight.position.set(-40, 28, -42);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Subtle ground drafting plate (y = -0.02 to prevent Z-fighting)
    const floorTex = createBuildPlateTexture(maxAniso);
    floorTex.repeat.set(56, 56);
    const floorGeo = new THREE.PlaneGeometry(920, 920);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorTex,
      roughness: 0.96,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const gridFloor = new THREE.Mesh(floorGeo, floorMat);
    gridFloor.rotation.x = -Math.PI / 2;
    gridFloor.position.y = -0.02;
    gridFloor.receiveShadow = !isSoftwareGl;
    scene.add(gridFloor);

    // Soft grounding contact shadow disc beneath structure footprint
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.005;
    scene.add(shadowPlane);

    const voxelGroup = new THREE.Group();
    scene.add(voxelGroup);

    // Interactive voxel inspection wireframes (hover + pinned selection)
    const unitHighlightGeo = new THREE.BoxGeometry(1.035, 1.035, 1.035);
    const hoverEdgesGeo = new THREE.EdgesGeometry(unitHighlightGeo);
    const hoverMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
    });
    const hoverBox = new THREE.LineSegments(hoverEdgesGeo, hoverMat);
    hoverBox.visible = false;
    hoverBox.renderOrder = 9;
    scene.add(hoverBox);

    const selectEdgesGeo = new THREE.EdgesGeometry(unitHighlightGeo);
    const selectMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 1,
      toneMapped: false,
    });
    const selectBox = new THREE.LineSegments(selectEdgesGeo, selectMat);
    selectBox.visible = false;
    selectBox.renderOrder = 10;
    scene.add(selectBox);

    // Toggleable structure bounding box cage + front (+Z) facing indicator
    const boundsGroup = new THREE.Group();
    boundsGroup.visible = false;
    const initialBoundsGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const boundsMat = new THREE.LineBasicMaterial({
      color: 0x7c98b3,
      transparent: true,
      opacity: 0.52,
    });
    const boundsLine = new THREE.LineSegments(initialBoundsGeo, boundsMat);
    boundsGroup.add(boundsLine);

    const frontMarkerGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.5, 0.04, 0.5),
      new THREE.Vector3(0.5, 0.04, 0.5),
    ]);
    const frontMarkerMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const frontMarker = new THREE.Line(frontMarkerGeo, frontMarkerMat);
    boundsGroup.add(frontMarker);
    scene.add(boundsGroup);

    const voxelGeo = new THREE.BoxGeometry(1, 1, 1);
    // Authentic upright Minecraft End Rod geometry: crisp glowing ivory shaft + dark collar base
    const rodShaftGeo = new THREE.BoxGeometry(0.32, 0.9, 0.32);
    rodShaftGeo.translate(0, 0.05, 0);
    const rodBaseGeo = new THREE.BoxGeometry(0.46, 0.14, 0.46);
    rodBaseGeo.translate(0, -0.43, 0);
    const barsGeo = new THREE.BoxGeometry(0.24, 1.0, 0.24);

    const voxelTex = createVoxelFaceTexture(maxAniso);
    const voxelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, // must stay white so instanceColor tints accurately
      map: voxelTex,
      roughness: 0.88,
      metalness: 0.02,
    });
    const emissiveMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: voxelTex,
      toneMapped: false,
    });
    const rodShaftMat = new THREE.MeshBasicMaterial({
      color: 0xfffaf0,
      toneMapped: false,
    });
    const rodBaseMat = new THREE.MeshStandardMaterial({
      color: 0x867a84,
      roughness: 0.72,
      metalness: 0.12,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xd6edf4,
      map: voxelTex,
      transparent: true,
      opacity: 0.44,
      roughness: 0.16,
      metalness: 0.05,
      depthWrite: false,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x2682e2,
      map: voxelTex,
      transparent: true,
      opacity: 0.78,
      roughness: 0.14,
      metalness: 0.1,
    });
    const barsMat = new THREE.MeshStandardMaterial({
      color: 0x8f969c,
      roughness: 0.52,
      metalness: 0.65,
    });

    // Software-safe on-demand render loop with smooth camera preset transitions
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let transitionActive = false;
    let lastFrameTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
        lastFrameTime = now;

        let needsMoreFrames = false;
        if (transitionActive) {
          const alpha = 1 - Math.exp(-9 * dt);
          camera.position.lerp(_targetCamPos, alpha);
          controls.target.lerp(_targetLookAt, alpha);
          if (
            camera.position.distanceToSquared(_targetCamPos) < 0.04 &&
            controls.target.distanceToSquared(_targetLookAt) < 0.02
          ) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            transitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        if (controls.autoRotate && !isSoftwareGl) {
          needsMoreFrames = true;
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const fitCamera = (preset: CameraPreset, instant = false) => {
      const g = gridRef.current;
      const cw = Math.max(1, container.clientWidth);
      const isCompact = cw < 640;
      const maxDim = Math.max(g.sizeX, g.sizeY, g.sizeZ, 8);
      const dist = maxDim * (isCompact ? 2.05 : 1.72) + 8;
      // Scale atmospheric fog with monument size so 320-block Titan statues never fade out
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.near = Math.max(240, dist * 1.6);
        scene.fog.far = Math.max(680, dist * 3.8);
      }
      // Aim slightly below vertical midpoint so the structure sits nicely above the bottom control dock
      const centerY = g.sizeY * (isCompact ? 0.36 : 0.42);
      _targetLookAt.set(0, centerY, 0);

      if (preset === 'front') {
        _targetCamPos.set(0, centerY + maxDim * 0.08, dist * 1.05);
      } else if (preset === 'back') {
        _targetCamPos.set(0, centerY + maxDim * 0.08, -dist * 1.05);
      } else if (preset === 'top') {
        _targetCamPos.set(0, dist * 1.25 + centerY, Math.max(0.5, g.sizeZ * 0.08));
      } else if (preset === 'side') {
        _targetCamPos.set(dist * 1.05, centerY + maxDim * 0.12, 0);
      } else {
        _targetCamPos.set(dist * 0.58, centerY + dist * 0.36, dist * 0.82);
      }

      if (instant || isSoftwareGl) {
        transitionActive = false;
        controls.target.copy(_targetLookAt);
        camera.position.copy(_targetCamPos);
        controls.update();
        requestRender();
      } else {
        lastFrameTime = performance.now();
        transitionActive = true;
        requestRender();
      }
    };

    const captureSnapshot = () => {
      try {
        renderer.render(scene, camera);
        const dataUrl = renderer.domElement.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `hexavora-preview-${gridRef.current.sizeX}x${gridRef.current.sizeY}x${gridRef.current.sizeZ}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setSnapshotSaved(true);
        window.setTimeout(() => setSnapshotSaved(false), 1800);
      } catch {
        // Ignore security/context snapshot errors gracefully
      }
    };

    // Raycast helper for hover & click block inspection
    const pickVoxelAtEvent = (e: PointerEvent): VoxelMeta | null => {
      const refs = sceneRefs.current;
      if (!refs || refs.pickTargets.length === 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);

      const meshes = refs.pickTargets.map((t) => t.mesh);
      const hits = _raycaster.intersectObjects(meshes, false);
      if (hits.length === 0) return null;
      const hit = hits[0];
      if (hit.instanceId === undefined) return null;
      const bucket = refs.pickTargets.find((t) => t.mesh === hit.object);
      if (!bucket) return null;
      return bucket.data[hit.instanceId] ?? null;
    };

    let lastHoverTime = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let isDraggingPointer = false;

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      isDraggingPointer = true;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isDraggingPointer) {
        if (hoverBox.visible) {
          hoverBox.visible = false;
          requestRender();
        }
        return;
      }
      const now = performance.now();
      if (now - lastHoverTime < 40) return;
      lastHoverTime = now;

      const meta = pickVoxelAtEvent(e);
      if (meta) {
        hoverBox.scale.setScalar(meta.step);
        hoverBox.position.set(meta.px, meta.py, meta.pz);
        hoverBox.visible = true;
        renderer.domElement.style.cursor = 'pointer';
        if (!pinnedRef.current) {
          setInspectedVoxel(resolveVoxelMeta(meta, false));
        }
        requestRender();
      } else {
        if (hoverBox.visible) {
          hoverBox.visible = false;
          requestRender();
        }
        renderer.domElement.style.cursor = 'grab';
        if (!pinnedRef.current) {
          setInspectedVoxel(null);
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      isDraggingPointer = false;
      const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (moved > 5) return; // ignore orbit drags

      const meta = pickVoxelAtEvent(e);
      if (meta) {
        const next = resolveVoxelMeta(meta, true);
        pinnedRef.current = next;
        setInspectedVoxel(next);
        setCopiedId(false);
        selectBox.scale.setScalar(meta.step);
        selectBox.position.set(meta.px, meta.py, meta.pz);
        selectBox.visible = true;
        requestRender();
      } else {
        pinnedRef.current = null;
        setInspectedVoxel(null);
        if (selectBox.visible) {
          selectBox.visible = false;
          requestRender();
        }
      }
    };

    const handlePointerLeave = () => {
      isDraggingPointer = false;
      if (hoverBox.visible) {
        hoverBox.visible = false;
        requestRender();
      }
      renderer.domElement.style.cursor = 'grab';
      if (!pinnedRef.current) {
        setInspectedVoxel(null);
      }
    };

    const handleControlStart = () => {
      transitionActive = false;
    };

    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', requestRender);
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    let resizeRaf = 0;
    const handleResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (disposed || !container) return;
        const cw = Math.max(1, container.clientWidth);
        const ch = Math.max(1, container.clientHeight);
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch, false);
        requestRender();
      });
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const dispose = () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(resizeRaf);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      if (sceneRefs.current?.instancedMesh) {
        sceneRefs.current.instancedMesh.dispose();
      }
      if (sceneRefs.current?.emissiveMesh) {
        sceneRefs.current.emissiveMesh.dispose();
      }
      if (sceneRefs.current?.rodShaftMesh) {
        sceneRefs.current.rodShaftMesh.dispose();
      }
      if (sceneRefs.current?.rodBaseMesh) {
        sceneRefs.current.rodBaseMesh.dispose();
      }
      if (sceneRefs.current?.glassMesh) {
        sceneRefs.current.glassMesh.dispose();
      }
      if (sceneRefs.current?.waterMesh) {
        sceneRefs.current.waterMesh.dispose();
      }
      if (sceneRefs.current?.barsMesh) {
        sceneRefs.current.barsMesh.dispose();
      }
      unitHighlightGeo.dispose();
      hoverEdgesGeo.dispose();
      hoverMat.dispose();
      selectEdgesGeo.dispose();
      selectMat.dispose();
      boundsLine.geometry.dispose();
      boundsMat.dispose();
      frontMarkerGeo.dispose();
      frontMarkerMat.dispose();
      voxelGeo.dispose();
      rodShaftGeo.dispose();
      rodBaseGeo.dispose();
      barsGeo.dispose();
      voxelMat.dispose();
      emissiveMat.dispose();
      rodShaftMat.dispose();
      rodBaseMat.dispose();
      glassMat.dispose();
      waterMat.dispose();
      barsMat.dispose();
      voxelTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };

    sceneRefs.current = {
      scene,
      camera,
      controls,
      renderer,
      hemiLight,
      keyLight,
      rimLight,
      voxelGroup,
      gridFloor,
      shadowPlane,
      hoverBox,
      selectBox,
      boundsGroup,
      boundsLine,
      frontMarker,
      voxelGeo,
      rodShaftGeo,
      rodBaseGeo,
      barsGeo,
      voxelMat,
      emissiveMat,
      rodShaftMat,
      rodBaseMat,
      glassMat,
      waterMat,
      barsMat,
      instancedMesh: null,
      emissiveMesh: null,
      rodShaftMesh: null,
      rodBaseMesh: null,
      glassMesh: null,
      waterMesh: null,
      barsMesh: null,
      pickTargets: [],
      isSoftwareGl,
      requestRender,
      fitCamera,
      captureSnapshot,
      dispose,
    };

    return () => {
      dispose();
      sceneRefs.current = null;
    };
  }, [resolveVoxelMeta]);

  // Rebuild InstancedMesh whenever the quantized VoxelGrid changes
  const lastDimsRef = useRef<string>('');
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;

    const clearMesh = (
      key:
        | 'instancedMesh'
        | 'emissiveMesh'
        | 'rodShaftMesh'
        | 'rodBaseMesh'
        | 'glassMesh'
        | 'waterMesh'
        | 'barsMesh'
    ) => {
      const m = ctx[key];
      if (m) {
        ctx.voxelGroup.remove(m);
        m.dispose();
        ctx[key] = null;
      }
    };
    clearMesh('instancedMesh');
    clearMesh('emissiveMesh');
    clearMesh('rodShaftMesh');
    clearMesh('rodBaseMesh');
    clearMesh('glassMesh');
    clearMesh('waterMesh');
    clearMesh('barsMesh');
    ctx.pickTargets = [];
    ctx.hoverBox.visible = false;

    const allSurface = extractSurfaceVoxels(grid);
    // Filter by horizontal Y-slice inspector (1-indexed from ground Y=1 up to grid.sizeY)
    const sliceLimit = Math.max(1, Math.min(grid.sizeY, maxLayer));
    const sliced =
      sliceLimit < grid.sizeY
        ? allSurface.filter((v) => v.y < sliceLimit)
        : allSurface;

    // Render 1:1 full block resolution up to 165k (software GL) / 240k (hardware GPU)
    // so even 320-wide Titan cinematic statues show razor-sharp 1:1 pixel accuracy.
    // Only engage watertight spatial clustering for ultra-extreme dense grids beyond budget.
    const MAX_PREVIEW_VOXELS = ctx.isSoftwareGl ? 165000 : 240000;
    let proxyStep = 1;
    let voxels = sliced;
    if (sliced.length > MAX_PREVIEW_VOXELS) {
      proxyStep = 2;
      const cluster = (step: number) => {
        const seen = new Map<number, (typeof sliced)[number]>();
        const sy = Math.ceil(grid.sizeY / step);
        const sz = Math.ceil(grid.sizeZ / step);
        for (let i = 0; i < sliced.length; i++) {
          const v = sliced[i];
          const cx = Math.floor(v.x / step);
          const cy = Math.floor(v.y / step);
          const cz = Math.floor(v.z / step);
          const key = (cx * sy + cy) * sz + cz;
          const prev = seen.get(key);
          // Prefer the front-most (highest Z) voxel so facial/armor colors win over stone backing
          if (!prev || v.z >= prev.z) {
            seen.set(key, { x: cx * step, y: cy * step, z: cz * step, blockId: v.blockId });
          }
        }
        return Array.from(seen.values());
      };
      voxels = cluster(proxyStep);
      if (voxels.length > MAX_PREVIEW_VOXELS) {
        proxyStep = 3;
        voxels = cluster(proxyStep).slice(0, MAX_PREVIEW_VOXELS);
      }
    }
    setPreviewSampled(proxyStep > 1);

    const stdVoxels: typeof voxels = [];
    const glowVoxels: typeof voxels = [];
    const rodVoxels: typeof voxels = [];
    const glassVoxels: typeof voxels = [];
    const waterVoxels: typeof voxels = [];
    const barVoxels: typeof voxels = [];
    for (let i = 0; i < voxels.length; i++) {
      const b = BLOCK_BY_ID[voxels[i].blockId];
      if (voxels[i].blockId === 'minecraft:water') waterVoxels.push(voxels[i]);
      else if (b?.shape === 'rod') rodVoxels.push(voxels[i]);
      else if (b?.shape === 'glass') glassVoxels.push(voxels[i]);
      else if (b?.shape === 'bars') barVoxels.push(voxels[i]);
      else if (b?.emissive) glowVoxels.push(voxels[i]);
      else stdVoxels.push(voxels[i]);
    }

    const offsetX = -grid.sizeX / 2 + proxyStep * 0.5;
    const offsetZ = -grid.sizeZ / 2 + proxyStep * 0.5;
    _scale.set(proxyStep, proxyStep, proxyStep);

    const pickTargets: Array<{ mesh: THREE.InstancedMesh; data: VoxelMeta[] }> = [];

    const buildMesh = (
      list: typeof voxels,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      castRecv: boolean,
      useInstanceColor: boolean,
      isGlow: boolean,
      pickable = true
    ) => {
      if (list.length === 0) return null;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      mesh.castShadow = castRecv && !ctx.isSoftwareGl;
      mesh.receiveShadow = castRecv && !ctx.isSoftwareGl;
      const metaList: VoxelMeta[] = pickable ? new Array(list.length) : [];

      for (let i = 0; i < list.length; i++) {
        const v = list[i];
        const px = v.x + offsetX;
        const py = v.y + proxyStep * 0.5;
        const pz = v.z + offsetZ;
        _pos.set(px, py, pz);
        _matrix.compose(_pos, _quat, _scale);
        mesh.setMatrixAt(i, _matrix);

        if (pickable) {
          metaList[i] = { x: v.x, y: v.y, z: v.z, blockId: v.blockId, px, py, pz, step: proxyStep };
        }

        if (useInstanceColor) {
          const block = BLOCK_BY_ID[v.blockId];
          if (block) {
            const boost = isGlow ? 1.06 : 1.0;
            _color.setRGB(
              Math.min(1, (block.rgb[0] / 255) * boost),
              Math.min(1, (block.rgb[1] / 255) * boost),
              Math.min(1, (block.rgb[2] / 255) * boost),
              THREE.SRGBColorSpace
            );
          } else {
            _color.setHex(0x888888);
          }
          mesh.setColorAt(i, _color);
        }
      }

      mesh.instanceMatrix.needsUpdate = true;
      if (useInstanceColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      if (pickable) {
        pickTargets.push({ mesh, data: metaList });
      }
      return mesh;
    };

    const stdMesh = buildMesh(stdVoxels, ctx.voxelGeo, ctx.voxelMat, true, true, false, true);
    if (stdMesh) {
      ctx.voxelGroup.add(stdMesh);
      ctx.instancedMesh = stdMesh;
    }
    const glowMesh = buildMesh(glowVoxels, ctx.voxelGeo, ctx.emissiveMat, false, true, true, true);
    if (glowMesh) {
      ctx.voxelGroup.add(glowMesh);
      ctx.emissiveMesh = glowMesh;
    }
    const rodShaftMesh = buildMesh(rodVoxels, ctx.rodShaftGeo, ctx.rodShaftMat, false, false, true, true);
    if (rodShaftMesh) {
      ctx.voxelGroup.add(rodShaftMesh);
      ctx.rodShaftMesh = rodShaftMesh;
    }
    const rodBaseMesh = buildMesh(rodVoxels, ctx.rodBaseGeo, ctx.rodBaseMat, true, false, false, false);
    if (rodBaseMesh) {
      ctx.voxelGroup.add(rodBaseMesh);
      ctx.rodBaseMesh = rodBaseMesh;
    }
    const glassMesh = buildMesh(glassVoxels, ctx.voxelGeo, ctx.glassMat, false, false, false, true);
    if (glassMesh) {
      ctx.voxelGroup.add(glassMesh);
      ctx.glassMesh = glassMesh;
    }
    const waterMesh = buildMesh(waterVoxels, ctx.voxelGeo, ctx.waterMat, false, false, false, true);
    if (waterMesh) {
      ctx.voxelGroup.add(waterMesh);
      ctx.waterMesh = waterMesh;
    }
    const barsMesh = buildMesh(barVoxels, ctx.barsGeo, ctx.barsMat, true, false, false, true);
    if (barsMesh) {
      ctx.voxelGroup.add(barsMesh);
      ctx.barsMesh = barsMesh;
    }
    ctx.pickTargets = pickTargets;
    _scale.set(1, 1, 1);

    // Update bounding box cage to exact export footprint + front (+Z) facing line
    ctx.boundsLine.geometry.dispose();
    const boxTmp = new THREE.BoxGeometry(
      Math.max(1, grid.sizeX) + 0.08,
      Math.max(1, grid.sizeY) + 0.08,
      Math.max(1, grid.sizeZ) + 0.08
    );
    ctx.boundsLine.geometry = new THREE.EdgesGeometry(boxTmp);
    boxTmp.dispose();
    ctx.boundsLine.position.set(0, grid.sizeY / 2, 0);
    const frontPos = ctx.frontMarker.geometry.getAttribute('position') as THREE.BufferAttribute;
    frontPos.setXYZ(0, -grid.sizeX / 2, 0.05, grid.sizeZ / 2 + 0.14);
    frontPos.setXYZ(1, grid.sizeX / 2, 0.05, grid.sizeZ / 2 + 0.14);
    frontPos.needsUpdate = true;

    // Hide selection box if the pinned block got sliced away
    if (pinnedRef.current && pinnedRef.current.y > sliceLimit) {
      pinnedRef.current = null;
      setInspectedVoxel(null);
      ctx.selectBox.visible = false;
    }

    // Scale contact shadow plane to fit structure footprint nicely
    ctx.shadowPlane.scale.set(
      Math.max(4, grid.sizeX * 1.45),
      Math.max(4, grid.sizeZ * 1.9 + grid.sizeY * 0.25),
      1
    );

    const dimsKey = `${grid.sizeX}x${grid.sizeY}x${grid.sizeZ}`;
    if (lastDimsRef.current !== dimsKey) {
      lastDimsRef.current = dimsKey;
      pinnedRef.current = null;
      setInspectedVoxel(null);
      ctx.selectBox.visible = false;
      ctx.fitCamera(activePreset, true);
    } else {
      ctx.requestRender();
    }
  }, [grid, maxLayer]);

  // Honor external lighting preset requests (e.g. auto-Night when clicking End Rod preset)
  const lastLightSeqRef = useRef<number>(0);
  useEffect(() => {
    if (!requestedLighting || requestedLighting.seq === lastLightSeqRef.current) return;
    lastLightSeqRef.current = requestedLighting.seq;
    setLightingPreset(requestedLighting.preset);
  }, [requestedLighting]);

  // Apply real GPU/RAM scaling & adaptive backdrop when device theme tier changes
  const prevTierRef = useRef(themeProfile.id);
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const dpr = ctx.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, themeProfile.maxPixelRatio);
    ctx.renderer.setPixelRatio(dpr);
    ctx.renderer.shadowMap.enabled = !ctx.isSoftwareGl && themeProfile.enableShadows;
    ctx.renderer.shadowMap.needsUpdate = true;

    const prevTier = prevTierRef.current;
    prevTierRef.current = themeProfile.id;
    if (themeProfile.id === 'blueprint' && lightingPreset !== 'day') {
      setLightingPreset('day');
    } else if (prevTier === 'blueprint' && themeProfile.id !== 'blueprint' && lightingPreset === 'day') {
      setLightingPreset('night');
    } else {
      ctx.requestRender();
    }
  }, [themeProfile.id, themeProfile.maxPixelRatio, themeProfile.enableShadows, lightingPreset]);

  // Apply Daylight / Sunset / Night studio lighting preset
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const cfg = LIGHTING_CONFIGS[lightingPreset];
    const resolvedBg =
      themeProfile.id === 'blueprint' && lightingPreset === 'day'
        ? new THREE.Color('#EAE6DC').getHex()
        : themeProfile.id === 'glass' && lightingPreset === 'night'
        ? new THREE.Color('#0A1020').getHex()
        : themeProfile.id === 'command' && lightingPreset === 'night'
        ? new THREE.Color('#0F131A').getHex()
        : cfg.bg;
    ctx.scene.background = new THREE.Color(resolvedBg);
    if (ctx.scene.fog instanceof THREE.Fog) {
      ctx.scene.fog.color.setHex(resolvedBg);
    }
    ctx.renderer.setClearColor(resolvedBg, 1);
    ctx.renderer.toneMappingExposure = cfg.exposure;
    ctx.hemiLight.color.setHex(cfg.hemiSky);
    ctx.hemiLight.groundColor.setHex(cfg.hemiGround);
    ctx.hemiLight.intensity = cfg.hemiInt;
    ctx.keyLight.color.setHex(cfg.keyColor);
    ctx.keyLight.intensity = cfg.keyInt;
    ctx.rimLight.color.setHex(cfg.rimColor);
    ctx.rimLight.intensity = cfg.rimInt;
    if (ctx.gridFloor.material instanceof THREE.MeshStandardMaterial) {
      const floorTint =
        lightingPreset === 'night'
          ? 0x2c3846
          : lightingPreset === 'sunset'
          ? 0xefe0d2
          : 0xffffff;
      ctx.gridFloor.material.color.setHex(floorTint);
    }
    if (ctx.shadowPlane.material instanceof THREE.MeshBasicMaterial) {
      ctx.shadowPlane.material.opacity = lightingPreset === 'night' ? 0.24 : 0.72;
    }
    ctx.requestRender();
  }, [lightingPreset]);

  // Toggle ground grid visibility
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    ctx.gridFloor.visible = showGridFloor;
    ctx.requestRender();
  }, [showGridFloor]);

  // Toggle structure bounding cage visibility
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    ctx.boundsGroup.visible = showBounds;
    ctx.requestRender();
  }, [showBounds]);

  // Toggle turntable auto-orbit
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    ctx.controls.autoRotate = autoRotate && !ctx.isSoftwareGl && viewMode === '3d';
    if (ctx.controls.autoRotate) {
      ctx.requestRender();
    }
  }, [autoRotate, viewMode]);

  // Layer-by-layer build playback animation
  useEffect(() => {
    if (!isPlayingLayers) return;
    if (viewMode !== '3d' || grid.sizeY <= 1) {
      setIsPlayingLayers(false);
      return;
    }
    // Pace duration cleanly (~6s for tall builds, crisp ~120ms steps for short ones)
    const stepMs = Math.max(45, Math.min(220, Math.round(6000 / Math.max(1, grid.sizeY))));
    const timer = window.setInterval(() => {
      const current = maxLayerRef.current;
      if (current >= grid.sizeY) {
        setIsPlayingLayers(false);
      } else {
        onChangeMaxLayer(current + 1);
      }
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlayingLayers, viewMode, grid.sizeY, onChangeMaxLayer]);

  // Keyboard shortcuts (H = toggle controls, R = reset camera, Esc = clear block selection)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        if (viewMode === '3d') {
          sceneRefs.current?.fitCamera(activePreset);
        }
      } else if (e.key === 'Escape' && pinnedRef.current) {
        pinnedRef.current = null;
        setInspectedVoxel(null);
        const ctx = sceneRefs.current;
        if (ctx) {
          ctx.selectBox.visible = false;
          ctx.requestRender();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePreset, viewMode]);

  // Re-render when toggling back from 2D to 3D
  useEffect(() => {
    if (viewMode === '3d') {
      sceneRefs.current?.requestRender();
    }
  }, [viewMode]);

  const handlePreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    if (viewMode !== '3d') onChangeViewMode('3d');
    sceneRefs.current?.fitCamera(preset);
  };

  const handleToggleLayerPlayback = () => {
    if (isPlayingLayers) {
      setIsPlayingLayers(false);
      return;
    }
    if (maxLayer >= grid.sizeY) {
      onChangeMaxLayer(1);
    }
    setIsPlayingLayers(true);
  };

  const handleClearPinnedBlock = () => {
    pinnedRef.current = null;
    setInspectedVoxel(null);
    const ctx = sceneRefs.current;
    if (ctx) {
      ctx.selectBox.visible = false;
      ctx.requestRender();
    }
  };

  const handleCopyBlockId = (blockId: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(blockId).catch(() => {});
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1500);
  };

  const activeLight = LIGHTING_CONFIGS[lightingPreset];
  const isNight = activeLight.uiDark;

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{ backgroundColor: `#${activeLight.bg.toString(16).padStart(6, '0')}` }}
    >
      {/* Dedicated WebGL canvas mount node — isolated from sibling overlays */}
      <div
        ref={mountRef}
        className={`w-full h-full ${viewMode === '3d' && !webglError ? 'block' : 'hidden'}`}
      />

      {/* 2D Blueprint slot */}
      {viewMode === '2d' && (
        <div className="w-full h-full flex items-center justify-center p-4 pb-20 bg-[#0F151B]">
          {children2D}
        </div>
      )}

      {/* WebGL unavailable fallback */}
      {viewMode === '3d' && webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-[#0F151B]">
          <p className="text-base font-medium text-[#F1F5F8] mb-2">{webglError}</p>
          <button
            type="button"
            onClick={() => onChangeViewMode('2d')}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#E59A38] text-[#141008] hover:bg-[#F2AD4E] transition-colors cursor-pointer"
          >
            Switch to 2D Blueprint
          </button>
        </div>
      )}

      {/* Top-left quiet unboxed structure metadata */}
      <div
        className={`pointer-events-none absolute top-4 left-4 z-10 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono tabular-nums ${
          viewMode === '3d' && isNight ? 'text-[#C8D4E0]' : 'text-[#2B372F]'
        }`}
        data-testid="viewport-stats"
      >
        <span className={`font-medium ${viewMode === '3d' && isNight ? 'text-white' : 'text-[#18201B]'}`}>
          {grid.sizeX}×{grid.sizeY}×{grid.sizeZ}
        </span>
        <span aria-hidden="true" className="opacity-55">·</span>
        <span>{grid.blockCount.toLocaleString()} blocks</span>
        <span aria-hidden="true" className="opacity-55">·</span>
        <span>{grid.palette.length} {grid.palette.length === 1 ? 'type' : 'types'}</span>
        {maxLayer < grid.sizeY && (
          <>
            <span aria-hidden="true" className="opacity-55">·</span>
            <span>Layer {Math.max(1, Math.min(grid.sizeY, maxLayer))}/{grid.sizeY}</span>
          </>
        )}
        {previewSampled && (
          <>
            <span aria-hidden="true" className="opacity-55">·</span>
            <span className="font-sans">Preview sampled (export is full detail)</span>
          </>
        )}
      </div>

      {/* Top-right hint (quiet, single line, desktop only) */}
      {viewMode === '3d' && !webglError && (
        <div
          className={`pointer-events-none hidden sm:block absolute top-4 right-4 z-10 text-xs ${
            isNight ? 'text-[#9FB0C2]' : 'text-[#526056]'
          }`}
        >
          Drag to orbit · Scroll to zoom · Click block to inspect
        </div>
      )}

      {/* Top-left compact block inspector readout (hover preview or pinned click) */}
      {viewMode === '3d' && !webglError && inspectedVoxel && (
        <div
          data-testid="voxel-inspector-chip"
          className={`absolute top-10 left-4 z-20 flex items-center gap-2.5 px-2.5 py-2 rounded-lg border shadow-md max-w-[300px] ${
            isNight
              ? 'bg-[#12181E]/95 border-[#2A3744] text-[#F1F5F8]'
              : 'bg-[#F8FAF8]/95 border-[#CBD5CD] text-[#18201B]'
          }`}
        >
          <span
            className="w-7 h-7 rounded border border-black/20 shrink-0 shadow-inner"
            style={{ backgroundColor: inspectedVoxel.hex }}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-semibold truncate">{inspectedVoxel.name}</span>
              {inspectedVoxel.badge && (
                <span
                  className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                    isNight ? 'bg-[#E59A38]/20 text-[#F2AD4E]' : 'bg-[#E59A38]/20 text-[#8A5610]'
                  }`}
                >
                  {inspectedVoxel.badge}
                </span>
              )}
            </div>
            <div
              className={`flex items-center gap-1.5 text-[10px] font-mono tabular-nums mt-0.5 ${
                isNight ? 'text-[#9FB0C2]' : 'text-[#526056]'
              }`}
            >
              <span className="truncate">{inspectedVoxel.blockId}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">
                {inspectedVoxel.x},{inspectedVoxel.y},{inspectedVoxel.z}
              </span>
            </div>
          </div>
          {inspectedVoxel.pinned && (
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyBlockId(inspectedVoxel.blockId)}
                aria-label="Copy block ID"
                title={copiedId ? 'Copied!' : 'Copy block ID'}
                className={`p-1 rounded transition-colors cursor-pointer ${
                  isNight
                    ? 'text-[#9FB0C2] hover:text-white hover:bg-[#1E2934]'
                    : 'text-[#526056] hover:text-[#18201B] hover:bg-[#E4EBE5]'
                }`}
              >
                {copiedId ? (
                  <Check className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={handleClearPinnedBlock}
                aria-label="Clear selected block"
                title="Clear selection (Esc)"
                className={`p-1 rounded transition-colors cursor-pointer ${
                  isNight
                    ? 'text-[#9FB0C2] hover:text-white hover:bg-[#1E2934]'
                    : 'text-[#526056] hover:text-[#18201B] hover:bg-[#E4EBE5]'
                }`}
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bottom-center collapsible camera, layer slice & lighting dock */}
      <div className="pointer-events-none absolute bottom-4 inset-x-3 lg:pr-[168px] z-20 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-expanded={!dockCollapsed}
          aria-label={dockCollapsed ? 'Show viewport controls' : 'Hide viewport controls'}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#C8D4E0] bg-[#12181E]/95 border border-[#26323D] rounded-md hover:text-white hover:border-[#3A4A5A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              Controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              Hide controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto flex flex-col items-center gap-1.5 max-w-full">
            {/* Layer-by-layer Y slice bar with build playback */}
            {viewMode === '3d' && grid.sizeY > 1 && (
              <div className="flex items-center gap-2 px-2.5 py-1.5 bg-[#12181E]/95 border border-[#26323D] rounded-lg max-w-full">
                <button
                  type="button"
                  onClick={handleToggleLayerPlayback}
                  aria-label={isPlayingLayers ? 'Pause layer build preview' : 'Play layer build preview'}
                  title={isPlayingLayers ? 'Pause layer build' : 'Play layer-by-layer build'}
                  className={`p-1 rounded-md transition-colors shrink-0 cursor-pointer ${
                    isPlayingLayers
                      ? 'bg-[#E59A38]/20 text-[#F2AD4E]'
                      : 'text-[#A9BACB] hover:text-white hover:bg-[#1B242D]'
                  }`}
                >
                  {isPlayingLayers ? (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
                <label
                  htmlFor="layer-slice-slider"
                  className="text-[11px] font-medium text-[#A9BACB] whitespace-nowrap shrink-0"
                >
                  Layer slice
                </label>
                <input
                  id="layer-slice-slider"
                  type="range"
                  min={1}
                  max={grid.sizeY}
                  step={1}
                  value={Math.max(1, Math.min(grid.sizeY, maxLayer))}
                  onChange={(e) => {
                    if (isPlayingLayers) setIsPlayingLayers(false);
                    onChangeMaxLayer(Number(e.target.value));
                  }}
                  className="studio-slider w-28 sm:w-40"
                />
                <span className="font-mono text-[11px] text-[#F1F5F8] tabular-nums whitespace-nowrap shrink-0 min-w-[66px] text-right">
                  Y {Math.max(1, Math.min(grid.sizeY, maxLayer))}/{grid.sizeY}
                </span>
              </div>
            )}

            <div
              role="toolbar"
              aria-label="Viewport view controls"
              className="flex items-center gap-1 p-1 bg-[#12181E]/95 border border-[#26323D] rounded-lg shadow-lg overflow-x-auto max-w-full"
            >
              {/* 3D / 2D toggle */}
              <div className="flex items-center bg-[#0B0F13] rounded-md p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeViewMode('3d')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === '3d'
                      ? 'bg-[#212B35] text-[#F1F5F8]'
                      : 'text-[#8FA2B5] hover:text-[#F1F5F8]'
                  }`}
                >
                  3D View
                </button>
                <button
                  type="button"
                  onClick={() => onChangeViewMode('2d')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === '2d'
                      ? 'bg-[#212B35] text-[#F1F5F8]'
                      : 'text-[#8FA2B5] hover:text-[#F1F5F8]'
                  }`}
                >
                  2D Blueprint
                </button>
              </div>

              <div className="w-px h-5 bg-[#26323D] mx-0.5 shrink-0" aria-hidden="true" />

              {/* Camera presets */}
              {(['iso', 'front', 'back', 'top', 'side'] as CameraPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePreset(preset)}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 capitalize cursor-pointer ${
                    viewMode === '3d' && activePreset === preset
                      ? 'bg-[#E59A38]/20 text-[#F2AD4E]'
                      : 'text-[#97A8B8] hover:bg-[#1B242D] hover:text-[#F1F5F8]'
                  }`}
                >
                  {preset}
                </button>
              ))}

              <button
                type="button"
                onClick={() => handlePreset(activePreset)}
                aria-label="Reset camera view"
                title="Reset camera (R)"
                className="p-1.5 text-[#97A8B8] hover:text-[#F1F5F8] hover:bg-[#1B242D] rounded-md transition-colors shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                aria-pressed={autoRotate}
                aria-label="Toggle turntable auto-rotate"
                title={
                  softwareRenderMode
                    ? 'Auto-rotate paused in software rendering mode'
                    : autoRotate
                      ? 'Stop turntable rotation'
                      : 'Auto-rotate model'
                }
                disabled={softwareRenderMode}
                className={`p-1.5 rounded-md transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  autoRotate
                    ? 'bg-[#E59A38]/20 text-[#F2AD4E]'
                    : 'text-[#97A8B8] hover:text-[#F1F5F8] hover:bg-[#1B242D]'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <div className="w-px h-5 bg-[#26323D] mx-0.5 shrink-0" aria-hidden="true" />

              {/* Lighting presets */}
              {(['night', 'sunset', 'day'] as LightingPreset[]).map((lp) => (
                <button
                  key={lp}
                  type="button"
                  onClick={() => setLightingPreset(lp)}
                  aria-pressed={lightingPreset === lp}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lightingPreset === lp
                      ? 'bg-[#E59A38]/20 text-[#F2AD4E]'
                      : 'text-[#97A8B8] hover:bg-[#1B242D] hover:text-[#F1F5F8]'
                  }`}
                >
                  {LIGHTING_CONFIGS[lp].label}
                </button>
              ))}

              <div className="w-px h-5 bg-[#26323D] mx-0.5 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onClick={onToggleGridFloor}
                aria-pressed={showGridFloor}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showGridFloor
                    ? 'bg-[#E59A38]/20 text-[#F2AD4E]'
                    : 'text-[#97A8B8] hover:bg-[#1B242D] hover:text-[#F1F5F8]'
                }`}
              >
                Grid
              </button>

              <button
                type="button"
                onClick={() => setShowBounds((v) => !v)}
                aria-pressed={showBounds}
                aria-label="Toggle export bounding box"
                title="Show export footprint bounds"
                className={`p-1.5 rounded-md transition-colors shrink-0 cursor-pointer ${
                  showBounds
                    ? 'bg-[#E59A38]/20 text-[#F2AD4E]'
                    : 'text-[#97A8B8] hover:text-[#F1F5F8] hover:bg-[#1B242D]'
                }`}
              >
                <Box className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {viewMode === '3d' && !webglError && (
                <button
                  type="button"
                  onClick={() => sceneRefs.current?.captureSnapshot()}
                  aria-label="Save 3D preview snapshot"
                  title={snapshotSaved ? 'Snapshot saved!' : 'Save PNG snapshot'}
                  className={`p-1.5 rounded-md transition-colors shrink-0 cursor-pointer ${
                    snapshotSaved
                      ? 'bg-[#34D399]/20 text-[#34D399]'
                      : 'text-[#97A8B8] hover:text-[#F1F5F8] hover:bg-[#1B242D]'
                  }`}
                >
                  {snapshotSaved ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
