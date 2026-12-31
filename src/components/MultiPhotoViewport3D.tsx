import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Copy,
  Hand,
  Move3D,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { BLOCK_BY_ID } from '../mc/palette';
import { extractSurfaceVoxels, type VoxelGrid } from '../mc/voxelizer';
import {
  clampLayerPosition,
  snapValue,
  type CompiledSceneLayer,
  type MergedSceneResult,
} from '../mc/sceneMerger';
import type { CameraPreset, LightingPreset } from './VoxelViewport3D';
import { useDeviceTheme } from '../ui/ThemeContext';

interface MultiPhotoViewport3DProps {
  merged: MergedSceneResult;
  selectedLayerId: string | null;
  onSelectLayer: (layerId: string | null) => void;
  onMoveLayer: (layerId: string, x: number, y: number, z: number) => void;
  previewMode: 'layers' | 'merged';
  onChangePreviewMode: (mode: 'layers' | 'merged') => void;
  snapStep: number;
  fitSignal?: number;
  onOpenAdjust?: () => void;
  onRotateSelected?: () => void;
  onNudgeSelectedY?: (delta: number) => void;
  onDuplicateSelected?: () => void;
  onDeleteSelected?: () => void;
  isAdmin?: boolean;
}

const LIGHT_PRESETS: Record<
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
    floorTint: number;
    label: string;
    uiDark: boolean;
  }
> = {
  night: {
    bg: 0x0f151b,
    hemiSky: 0x7392b8,
    hemiGround: 0x161d24,
    hemiInt: 0.78,
    keyColor: 0xffe4bf,
    keyInt: 1.24,
    rimColor: 0x5c8ab8,
    rimInt: 0.52,
    exposure: 0.98,
    floorTint: 0x728496,
    label: 'Obsidian',
    uiDark: true,
  },
  sunset: {
    bg: 0x261d22,
    hemiSky: 0xffc694,
    hemiGround: 0x2b2329,
    hemiInt: 0.68,
    keyColor: 0xff9f59,
    keyInt: 1.44,
    rimColor: 0x80a2d6,
    rimInt: 0.46,
    exposure: 0.96,
    floorTint: 0x8a7579,
    label: 'Sunset',
    uiDark: true,
  },
  day: {
    bg: 0xd8e0e6,
    hemiSky: 0xf4f9ff,
    hemiGround: 0x5b646d,
    hemiInt: 0.72,
    keyColor: 0xfff5e4,
    keyInt: 1.32,
    rimColor: 0xb6cee6,
    rimInt: 0.38,
    exposure: 0.96,
    floorTint: 0xffffff,
    label: 'Day',
    uiDark: false,
  },
};

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);
const _color = new THREE.Color();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();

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

function createVoxelTexture(maxAnisotropy: number): THREE.CanvasTexture {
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
        const hash = ((x * 73 + y * 151 + x * y * 31) % 13) - 6;
        const val = 247 + hash;
        ctx.fillStyle = `rgb(${val},${val},${val})`;
        ctx.fillRect(x * step, y * step, step, step);
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.11)';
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
  tex.needsUpdate = true;
  return tex;
}

function createBuildPlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18212A';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(130, 155, 178, 0.14)';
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
    ctx.strokeStyle = 'rgba(229, 154, 56, 0.24)';
    ctx.lineWidth = 2.5;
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

function buildVoxelInstancedMeshes(
  grid: VoxelGrid,
  boxGeo: THREE.BoxGeometry,
  voxelMat: THREE.MeshStandardMaterial,
  emissiveMat: THREE.MeshBasicMaterial,
  offsetX: number,
  offsetY: number,
  offsetZ: number,
  maxPreviewInstances: number
): THREE.Group {
  const group = new THREE.Group();
  const voxels = extractSurfaceVoxels(grid);
  if (voxels.length === 0) return group;

  const stride = voxels.length > maxPreviewInstances
    ? Math.ceil(voxels.length / maxPreviewInstances)
    : 1;

  const standard: typeof voxels = [];
  const glowing: typeof voxels = [];
  for (let i = 0; i < voxels.length; i += stride) {
    const v = voxels[i];
    const block = BLOCK_BY_ID[v.blockId];
    if (block?.emissive) glowing.push(v);
    else standard.push(v);
  }

  const populate = (list: typeof voxels, mat: THREE.Material) => {
    if (list.length === 0) return;
    const mesh = new THREE.InstancedMesh(boxGeo, mat, list.length);
    mesh.castShadow = list.length <= 8000;
    mesh.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      _pos.set(offsetX + v.x + 0.5, offsetY + v.y + 0.5, offsetZ + v.z + 0.5);
      _mat4.compose(_pos, _quat, _scale);
      mesh.setMatrixAt(i, _mat4);
      const b = BLOCK_BY_ID[v.blockId];
      _color.set(b?.hex ?? '#88929B');
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  };

  populate(standard, voxelMat);
  populate(glowing, emissiveMat);
  return group;
}

function disposeObjectGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      obj.dispose();
    } else if (obj instanceof THREE.Mesh && obj.userData.ownsGeo) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose());
    } else if (obj instanceof THREE.LineSegments) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose());
    }
  });
}

export function MultiPhotoViewport3D({
  merged,
  selectedLayerId,
  onSelectLayer,
  onMoveLayer,
  previewMode,
  onChangePreviewMode,
  snapStep,
  fitSignal,
  onOpenAdjust,
  onRotateSelected,
  onNudgeSelectedY,
  onDuplicateSelected,
  onDeleteSelected,
  isAdmin = false,
}: MultiPhotoViewport3DProps) {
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
  const [toolMode, setToolMode] = useState<'orbit' | 'move'>('orbit');
  const [dragReadout, setDragReadout] = useState<{ name: string; x: number; z: number } | null>(null);

  const onSelectLayerRef = useRef(onSelectLayer);
  onSelectLayerRef.current = onSelectLayer;
  const onMoveLayerRef = useRef(onMoveLayer);
  onMoveLayerRef.current = onMoveLayer;
  const toolModeRef = useRef(toolMode);
  toolModeRef.current = toolMode;
  const snapStepRef = useRef(snapStep);
  snapStepRef.current = snapStep;
  const compiledRef = useRef<CompiledSceneLayer[]>(merged.compiledLayers);
  compiledRef.current = merged.compiledLayers;
  const isAdminRef = useRef<boolean>(isAdmin);
  isAdminRef.current = isAdmin;

  const sceneCtxRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    renderer: THREE.WebGLRenderer;
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    contentGroup: THREE.Group;
    pickablesGroup: THREE.Group;
    floorMesh: THREE.Mesh;
    gridHelper: THREE.GridHelper;
    boxGeo: THREE.BoxGeometry;
    voxelMat: THREE.MeshStandardMaterial;
    emissiveMat: THREE.MeshBasicMaterial;
    layerGroupMap: Map<string, THREE.Group>;
    requestRender: () => void;
    fitCamera: (preset: CameraPreset) => void;
    isSoftwareGl: boolean;
  } | null>(null);

  const fittedOnceRef = useRef(false);

  // Initialize Three.js scene once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser.');
      return;
    }

    const w = mount.clientWidth || 800;
    const h = mount.clientHeight || 600;
    const initialLight = LIGHT_PRESETS.night;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialLight.exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(initialLight.bg, 1);
    mount.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context was interrupted. Switch tabs or reload to restore.');
    };
    const onRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialLight.bg);
    scene.fog = new THREE.Fog(initialLight.bg, 180, 460);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.22;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / Math.max(1, h), 0.5, 900);
    camera.position.set(58, 42, 62);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 8;
    controls.maxDistance = 360;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(0, 12, 0);
    controls.update();
    renderer.domElement.style.touchAction = 'none';

    const hemi = new THREE.HemisphereLight(
      initialLight.hemiSky,
      initialLight.hemiGround,
      initialLight.hemiInt
    );
    scene.add(hemi);

    const key = new THREE.DirectionalLight(initialLight.keyColor, initialLight.keyInt);
    key.position.set(55, 85, 48);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 10;
    key.shadow.camera.far = 260;
    const sd = 75;
    key.shadow.camera.left = -sd;
    key.shadow.camera.right = sd;
    key.shadow.camera.top = sd;
    key.shadow.camera.bottom = -sd;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rim = new THREE.DirectionalLight(initialLight.rimColor, initialLight.rimInt);
    rim.position.set(-56, 36, -54);
    scene.add(rim);

    // Architectural drafting build plate (centered at 0,0,0)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const plateTex = createBuildPlateTexture(maxAniso);
    plateTex.repeat.set(12, 12);
    const floorGeo = new THREE.PlaneGeometry(240, 240);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: plateTex,
      color: initialLight.floorTint,
      roughness: 0.96,
      metalness: 0.02,
      envMapIntensity: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.04;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const gridHelper = new THREE.GridHelper(240, 30, 0xe59a38, 0x2a3642);
    gridHelper.position.y = 0.01;
    const gridMats = Array.isArray(gridHelper.material)
      ? gridHelper.material
      : [gridHelper.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.34;
    });
    scene.add(gridHelper);

    // Shared voxel geometries & materials calibrated to match Studio's rich colors
    const voxelTex = createVoxelTexture(maxAniso);
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const voxelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: voxelTex,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.14,
    });
    const emissiveMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: voxelTex,
      toneMapped: false,
    });

    const contentGroup = new THREE.Group();
    const pickablesGroup = new THREE.Group();
    scene.add(contentGroup);
    scene.add(pickablesGroup);

    const layerGroupMap = new Map<string, THREE.Group>();

    // Coalesced on-demand renderer with software-WebGL pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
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
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);

    const fitCamera = (preset: CameraPreset) => {
      const box = new THREE.Box3().setFromObject(contentGroup);
      const center = new THREE.Vector3(0, 12, 0);
      const size = new THREE.Vector3(48, 28, 32);
      if (!box.isEmpty()) {
        box.getCenter(center);
        box.getSize(size);
      }
      const radius = Math.max(18, Math.max(size.x, size.y, size.z) * 0.9);
      const aspect = camera.aspect || 1;
      const portraitBoost = aspect < 1 ? Math.min(1.85, 1.05 / Math.max(0.55, aspect)) : 1;
      const dist = radius * 1.95 * portraitBoost;

      if (preset === 'iso') {
        camera.position.set(center.x + dist * 0.72, center.y + dist * 0.56, center.z + dist * 0.8);
      } else if (preset === 'front') {
        camera.position.set(center.x, center.y + size.y * 0.12, center.z + dist * 1.05);
      } else if (preset === 'top') {
        camera.position.set(center.x, center.y + dist * 1.25, center.z + 0.01);
      } else {
        camera.position.set(center.x + dist * 1.08, center.y + size.y * 0.16, center.z);
      }
      controls.target.copy(center);
      controls.update();
      requestRender();
    };

    // Direct 3D selection & XZ plane dragging
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let draggingLayerId: string | null = null;
    let dragOffsetX = 0;
    let dragOffsetZ = 0;
    let dragStartX = 0;
    let dragStartZ = 0;
    let dragMoved = false;
    let pointerDownClientX = 0;
    let pointerDownClientY = 0;

    const toNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownClientX = e.clientX;
      pointerDownClientY = e.clientY;
      dragMoved = false;
      if (toolModeRef.current !== 'move') return;

      toNdc(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickablesGroup.children, false);
      if (hits.length === 0) return;

      const hitLayerId = hits[0].object.userData.layerId as string | undefined;
      if (!hitLayerId) return;
      const cl = compiledRef.current.find((c) => c.layer.id === hitLayerId);
      if (!cl) return;

      onSelectLayerRef.current(hitLayerId);
      if (cl.layer.locked || (cl.layer.adminOnly && !isAdminRef.current)) return;
      _groundPlane.constant = -cl.layer.y;
      if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        draggingLayerId = hitLayerId;
        dragOffsetX = cl.layer.x - _hitPoint.x;
        dragOffsetZ = cl.layer.z - _hitPoint.z;
        dragStartX = cl.layer.x;
        dragStartZ = cl.layer.z;
        controls.enabled = false;
        renderer.domElement.setPointerCapture(e.pointerId);
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingLayerId) return;
      toNdc(e);
      raycaster.setFromCamera(pointer, camera);
      const cl = compiledRef.current.find((c) => c.layer.id === draggingLayerId);
      if (!cl) return;

      _groundPlane.constant = -cl.layer.y;
      if (!raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) return;

      const step = snapStepRef.current;
      const snappedX = snapValue(_hitPoint.x + dragOffsetX, step);
      const snappedZ = snapValue(_hitPoint.z + dragOffsetZ, step);
      const clamped = clampLayerPosition(snappedX, cl.layer.y, snappedZ);
      dragMoved = true;

      // Live smooth visual translation without re-voxelizing
      const grp = layerGroupMap.get(draggingLayerId);
      if (grp) {
        grp.position.set(clamped.x - dragStartX, 0, clamped.z - dragStartZ);
        requestRender();
      }
      setDragReadout({ name: cl.layer.name, x: clamped.x, z: clamped.z });
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggingLayerId) {
        const grp = layerGroupMap.get(draggingLayerId);
        if (grp && dragMoved) {
          const cl = compiledRef.current.find((c) => c.layer.id === draggingLayerId);
          if (cl) {
            const nx = Math.round(dragStartX + grp.position.x);
            const nz = Math.round(dragStartZ + grp.position.z);
            onMoveLayerRef.current(draggingLayerId, nx, cl.layer.y, nz);
          }
          grp.position.set(0, 0, 0);
        }
        draggingLayerId = null;
        controls.enabled = true;
        renderer.domElement.style.cursor = toolModeRef.current === 'move' ? 'grab' : 'default';
        setDragReadout(null);
        return;
      }

      // Click-to-select in Orbit mode when user barely dragged
      const movedPx = Math.hypot(e.clientX - pointerDownClientX, e.clientY - pointerDownClientY);
      if (movedPx < 6) {
        toNdc(e);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(pickablesGroup.children, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.layerId as string | undefined;
          if (hitId) onSelectLayerRef.current(hitId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    let resizeRaf = 0;
    const onResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (disposed) return;
        const nw = mount.clientWidth;
        const nh = mount.clientHeight;
        if (nw <= 0 || nh <= 0) return;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh, false);
        requestRender();
      });
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    sceneCtxRef.current = {
      scene,
      camera,
      controls,
      renderer,
      hemi,
      key,
      rim,
      contentGroup,
      pickablesGroup,
      floorMesh,
      gridHelper,
      boxGeo,
      voxelMat,
      emissiveMat,
      layerGroupMap,
      requestRender,
      fitCamera,
      isSoftwareGl,
    };

    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.cancelAnimationFrame(resizeRaf);
      window.clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      controls.dispose();
      disposeObjectGroup(contentGroup);
      disposeObjectGroup(pickablesGroup);
      boxGeo.dispose();
      voxelMat.dispose();
      emissiveMat.dispose();
      voxelTex.dispose();
      plateTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      sceneCtxRef.current = null;
    };
  }, []);

  // Update cursor hint when toolMode changes
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    ctx.renderer.domElement.style.cursor = toolMode === 'move' ? 'grab' : 'default';
  }, [toolMode]);

  // Apply real GPU/RAM scaling when device theme tier changes
  const prevTierRef = useRef(themeProfile.id);
  useEffect(() => {
    const ctx = sceneCtxRef.current;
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
  }, [themeProfile.id, themeProfile.maxPixelRatio, themeProfile.enableShadows]);

  // Apply lighting preset
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    const cfg = LIGHT_PRESETS[lightingPreset];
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
    ctx.hemi.color.setHex(cfg.hemiSky);
    ctx.hemi.groundColor.setHex(cfg.hemiGround);
    ctx.hemi.intensity = cfg.hemiInt;
    ctx.key.color.setHex(cfg.keyColor);
    ctx.key.intensity = cfg.keyInt;
    ctx.rim.color.setHex(cfg.rimColor);
    ctx.rim.intensity = cfg.rimInt;
    if (ctx.floorMesh.material instanceof THREE.MeshStandardMaterial) {
      ctx.floorMesh.material.color.setHex(cfg.floorTint);
    }
    ctx.requestRender();
  }, [lightingPreset, themeProfile.id]);

  // Rebuild 3D geometry when layers, selection, or preview mode change
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    disposeObjectGroup(ctx.contentGroup);
    ctx.contentGroup.clear();
    disposeObjectGroup(ctx.pickablesGroup);
    ctx.pickablesGroup.clear();
    ctx.layerGroupMap.clear();

    const maxPerLayer = Math.max(
      4000,
      Math.floor(32000 / Math.max(1, merged.compiledLayers.length))
    );

    if (previewMode === 'merged') {
      const mergedGroup = buildVoxelInstancedMeshes(
        merged.grid,
        ctx.boxGeo,
        ctx.voxelMat,
        ctx.emissiveMat,
        merged.originX,
        merged.originY,
        merged.originZ,
        32000
      );
      ctx.contentGroup.add(mergedGroup);
    } else {
      for (const cl of merged.compiledLayers) {
        if (!cl.layer.visible || cl.grid.blockCount === 0) continue;

        const layerGroup = new THREE.Group();
        const voxelsMesh = buildVoxelInstancedMeshes(
          cl.grid,
          ctx.boxGeo,
          ctx.voxelMat,
          ctx.emissiveMat,
          cl.minX,
          cl.minY,
          cl.minZ,
          maxPerLayer
        );
        layerGroup.add(voxelsMesh);

        // Selection bounding cage
        const isSelected = cl.layer.id === selectedLayerId;
        const bw = cl.maxX - cl.minX;
        const bh = cl.maxY - cl.minY;
        const bd = cl.maxZ - cl.minZ;
        const cx = (cl.minX + cl.maxX) * 0.5;
        const cy = (cl.minY + cl.maxY) * 0.5;
        const cz = (cl.minZ + cl.maxZ) * 0.5;

        if (isSelected) {
          const cageGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(bw + 0.5, bh + 0.5, bd + 0.5));
          const cageMat = new THREE.LineBasicMaterial({
            color: new THREE.Color(cl.layer.accentColor || '#E59A38'),
            transparent: true,
            opacity: 0.95,
          });
          const cage = new THREE.LineSegments(cageGeo, cageMat);
          cage.position.set(cx, cy, cz);
          layerGroup.add(cage);

          // Ground footprint frame directly underneath the selected structure
          const footGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(bw + 0.8, 0.14, bd + 0.8));
          const footMat = new THREE.LineBasicMaterial({
            color: 0xe59a38,
            transparent: true,
            opacity: 0.72,
          });
          const foot = new THREE.LineSegments(footGeo, footMat);
          foot.position.set(cx, 0.08, cz);
          layerGroup.add(foot);
        }

        ctx.contentGroup.add(layerGroup);
        ctx.layerGroupMap.set(cl.layer.id, layerGroup);

        // Invisible simplified raycast box for fast click/drag picking
        const proxyGeo = new THREE.BoxGeometry(Math.max(1, bw), Math.max(1, bh), Math.max(1, bd));
        const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
        const proxy = new THREE.Mesh(proxyGeo, proxyMat);
        proxy.position.set(cx, cy, cz);
        proxy.userData = { layerId: cl.layer.id, ownsGeo: true };
        ctx.pickablesGroup.add(proxy);
      }
    }

    if (!fittedOnceRef.current && merged.grid.blockCount > 0) {
      fittedOnceRef.current = true;
      ctx.fitCamera('iso');
    } else {
      ctx.requestRender();
    }
  }, [merged, selectedLayerId, previewMode]);

  // Refit camera when parent triggers Auto Create or layout rebuild
  useEffect(() => {
    if (!fitSignal) return;
    sceneCtxRef.current?.fitCamera(activePreset);
  }, [fitSignal, activePreset]);

  const handlePreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    sceneCtxRef.current?.fitCamera(preset);
  };

  const visibleCount = merged.compiledLayers.filter((c) => c.layer.visible).length;
  const activeLight = LIGHT_PRESETS[lightingPreset];
  const selectedCompiled = merged.compiledLayers.find((c) => c.layer.id === selectedLayerId);
  const selectedReadOnlyAdmin = Boolean(selectedCompiled?.layer.adminOnly && !isAdmin);
  const selectedLocked = Boolean(selectedCompiled?.layer.locked) || selectedReadOnlyAdmin;

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{ backgroundColor: `#${activeLight.bg.toString(16).padStart(6, '0')}` }}
    >
      <div
        ref={mountRef}
        data-testid="multiphoto-canvas"
        aria-label="Interactive 3D Multi-Photo structure merger viewport"
        className="w-full h-full"
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center p-8 text-center bg-[#0F151B] text-[#F1F5F8]">
          <p className="text-sm">{webglError}</p>
        </div>
      )}

      {/* Top-left compact live readout */}
      <div
        className={`pointer-events-none absolute top-4 left-4 z-10 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono tabular-nums ${
          activeLight.uiDark ? 'text-[#A9BACB]' : 'text-[#2D3944]'
        }`}
      >
        <span className={activeLight.uiDark ? 'text-[#F1F5F8] font-medium' : 'text-[#11171D] font-medium'}>
          {merged.grid.sizeX}×{merged.grid.sizeY}×{merged.grid.sizeZ}
        </span>
        <span aria-hidden="true" className="opacity-50">·</span>
        <span>{merged.grid.blockCount.toLocaleString()} blocks</span>
        <span aria-hidden="true" className="opacity-50">·</span>
        <span>{visibleCount} {visibleCount === 1 ? 'layer' : 'layers'}</span>
        {merged.overlapReplacedCount > 0 && (
          <>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span className="text-[#E59A38]">{merged.overlapReplacedCount.toLocaleString()} merged overlaps</span>
          </>
        )}
      </div>

      {/* Top-right interaction hint / live drag position */}
      <div
        className={`pointer-events-none hidden sm:block absolute top-4 right-4 z-10 text-xs ${
          dragReadout
            ? 'font-mono text-[#E59A38]'
            : activeLight.uiDark
            ? 'text-[#8FA2B5]'
            : 'text-[#4B5B69]'
        }`}
      >
        {dragReadout
          ? `Moving ${dragReadout.name} → X:${dragReadout.x} Z:${dragReadout.z}`
          : toolMode === 'move'
          ? 'Drag any photo build across the floor'
          : 'Click build to select · Drag to orbit · Scroll to zoom'}
      </div>

      {/* Bottom collapsible control dock (solid rgba surface, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute bottom-3 inset-x-3 lg:pr-[168px] z-20 flex flex-col items-center gap-1.5">
        {/* Selected piece thumb-friendly Quick Edit Bar */}
        {selectedCompiled && previewMode === 'layers' && (
          <div
            role="toolbar"
            aria-label={`Quick edit ${selectedCompiled.layer.name}`}
            className="pointer-events-auto flex items-center gap-0.5 p-1 bg-[#12181E]/95 border border-[#E59A38]/45 rounded-lg shadow-lg overflow-x-auto max-w-full"
          >
            <span className="hidden sm:inline px-2 text-[11px] font-medium text-[#E59A38] whitespace-nowrap max-w-[120px] truncate">
              {selectedCompiled.layer.name}
            </span>
            {onOpenAdjust && (
              <button
                type="button"
                onClick={onOpenAdjust}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#141008] bg-[#E59A38] rounded-md hover:bg-[#F2AD4E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                Adjust
              </button>
            )}
            {onRotateSelected && (
              <button
                type="button"
                disabled={selectedLocked}
                onClick={onRotateSelected}
                aria-label="Rotate selected 90 degrees"
                title="Rotate 90°"
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[#DCE6EF] hover:text-white hover:bg-[#1E2832] disabled:opacity-35 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{selectedCompiled.layer.rotationY}°</span>
              </button>
            )}
            {onNudgeSelectedY && (
              <>
                <button
                  type="button"
                  disabled={selectedLocked}
                  onClick={() => onNudgeSelectedY(1)}
                  aria-label="Lift structure up 1 block"
                  title="Lift +1 Y"
                  className="p-1.5 text-[#DCE6EF] hover:text-white hover:bg-[#1E2832] disabled:opacity-35 rounded-md shrink-0 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={selectedLocked || selectedCompiled.layer.y <= 0}
                  onClick={() => onNudgeSelectedY(-1)}
                  aria-label="Lower structure down 1 block"
                  title="Drop -1 Y"
                  className="p-1.5 text-[#DCE6EF] hover:text-white hover:bg-[#1E2832] disabled:opacity-35 rounded-md shrink-0 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            )}
            {onDuplicateSelected && (
              <button
                type="button"
                onClick={onDuplicateSelected}
                aria-label="Duplicate selected structure"
                title="Duplicate"
                className="p-1.5 text-[#DCE6EF] hover:text-white hover:bg-[#1E2832] rounded-md shrink-0 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            {onDeleteSelected && (
              <button
                type="button"
                disabled={selectedReadOnlyAdmin}
                onClick={onDeleteSelected}
                aria-label="Delete selected structure"
                title={selectedReadOnlyAdmin ? 'Admin-only layer' : 'Delete'}
                className="p-1.5 text-[#DCE6EF] hover:text-[#F07178] hover:bg-[#1E2832] disabled:opacity-35 rounded-md shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-expanded={!dockCollapsed}
          aria-label={dockCollapsed ? 'Show merger viewport controls' : 'Hide merger viewport controls'}
          className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#C8D4E0] bg-[#12181E]/95 border border-[#26323D] rounded-md hover:text-white hover:border-[#3A4A5A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              View controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              Hide controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div
            role="toolbar"
            aria-label="Multi-Photo 3D viewport controls"
            className="pointer-events-auto flex items-center gap-1 p-1 bg-[#12181E]/95 border border-[#26323D] rounded-lg shadow-lg overflow-x-auto max-w-full"
          >
            {/* Orbit vs Move Layer tool */}
            <div className="flex items-center bg-[#0B0F13] rounded-md p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setToolMode('orbit')}
                aria-pressed={toolMode === 'orbit'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  toolMode === 'orbit'
                    ? 'bg-[#212B35] text-[#F1F5F8]'
                    : 'text-[#8FA2B5] hover:text-[#F1F5F8]'
                }`}
              >
                <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                Orbit
              </button>
              <button
                type="button"
                onClick={() => setToolMode('move')}
                aria-pressed={toolMode === 'move'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  toolMode === 'move'
                    ? 'bg-[#E59A38] text-[#141008]'
                    : 'text-[#8FA2B5] hover:text-[#F1F5F8]'
                }`}
              >
                <Move3D className="w-3.5 h-3.5" aria-hidden="true" />
                Move Layer
              </button>
            </div>

            <div className="w-px h-5 bg-[#26323D] mx-0.5 shrink-0" aria-hidden="true" />

            {/* Live Layers vs Merged Preview */}
            <div className="flex items-center bg-[#0B0F13] rounded-md p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onChangePreviewMode('layers')}
                aria-pressed={previewMode === 'layers'}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  previewMode === 'layers'
                    ? 'bg-[#212B35] text-[#F1F5F8]'
                    : 'text-[#8FA2B5] hover:text-[#F1F5F8]'
                }`}
              >
                Layers
              </button>
              <button
                type="button"
                onClick={() => onChangePreviewMode('merged')}
                aria-pressed={previewMode === 'merged'}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  previewMode === 'merged'
                    ? 'bg-[#212B35] text-[#E59A38]'
                    : 'text-[#8FA2B5] hover:text-[#F1F5F8]'
                }`}
              >
                Merged
              </button>
            </div>

            <div className="w-px h-5 bg-[#26323D] mx-0.5 shrink-0" aria-hidden="true" />

            {/* Camera presets */}
            {(['iso', 'front', 'top', 'side'] as CameraPreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handlePreset(preset)}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 capitalize cursor-pointer ${
                  activePreset === preset
                    ? 'bg-[#E59A38]/20 text-[#F2AD4E]'
                    : 'text-[#97A8B8] hover:text-[#F1F5F8] hover:bg-[#1B242D]'
                }`}
              >
                {preset}
              </button>
            ))}

            <button
              type="button"
              onClick={() => handlePreset(activePreset)}
              aria-label="Reset multi-photo camera"
              title="Reset camera"
              className="p-1.5 text-[#97A8B8] hover:text-[#F1F5F8] hover:bg-[#1B242D] rounded-md transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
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
                    : 'text-[#97A8B8] hover:text-[#F1F5F8] hover:bg-[#1B242D]'
                }`}
              >
                {LIGHT_PRESETS[lp].label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
