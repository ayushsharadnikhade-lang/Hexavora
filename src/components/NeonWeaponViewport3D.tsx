import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildWeaponLoadoutCubes,
  NEON_SCOPE_BY_ID,
  type GunCubeRole,
  type NeonTheme,
  type NeonWeaponSpec,
  type ScopeId,
  type WeaponLoadout,
} from '../mc/neonArsenal';
import {
  renderArmoryTableFaceCanvas,
  renderWeaponSwatchTexture,
} from '../mc/neonRenderer';

export type NeonPreviewKind = 'weapon' | 'energy_cell' | 'armory_table';

interface NeonWeaponViewport3DProps {
  previewKind: NeonPreviewKind;
  weapon: NeonWeaponSpec | null;
  theme: NeonTheme;
  loadout: WeaponLoadout;
  autoSpin: boolean;
  fireSignal: number;
  scopeAdsOpen: boolean;
  enableWorldFx: boolean;
}

const TILE_UV_MAP: Record<GunCubeRole, { col: number; row: number }> = {
  chassis: { col: 0, row: 0 },
  dark: { col: 1, row: 0 },
  neon: { col: 2, row: 0 },
  accent: { col: 3, row: 0 },
  metal: { col: 0, row: 1 },
  vent: { col: 1, row: 1 },
  glass: { col: 2, row: 1 },
  grip: { col: 3, row: 1 },
};

function makeTileMaterial(
  atlasCanvas: HTMLCanvasElement,
  role: GunCubeRole,
  theme: NeonTheme
): THREE.Material {
  // Pure emissive-look unlit materials keep neon strips deeply saturated with zero white blowout
  if (role === 'neon') {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(theme.primaryHex),
    });
  }
  if (role === 'accent') {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(theme.secondaryHex),
    });
  }

  const { col, row } = TILE_UV_MAP[role];
  const tile = document.createElement('canvas');
  tile.width = 32;
  tile.height = 32;
  const tctx = tile.getContext('2d');
  if (tctx) {
    tctx.drawImage(atlasCanvas, col * 32, row * 32, 32, 32, 0, 0, 32, 32);
  }
  const tex = new THREE.CanvasTexture(tile);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  if (role === 'glass') {
    return new THREE.MeshStandardMaterial({
      map: tex,
      color: new THREE.Color(theme.primaryHex),
      emissive: new THREE.Color(theme.primaryHex),
      emissiveIntensity: 0.42,
      roughness: 0.08,
      metalness: 0.65,
      transparent: true,
      opacity: 0.78,
    });
  }
  if (role === 'vent') {
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(theme.primaryHex),
      emissiveIntensity: 0.28,
      roughness: 0.55,
      metalness: 0.5,
    });
  }
  if (role === 'metal') {
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.28,
      metalness: 0.86,
    });
  }
  if (role === 'chassis') {
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.42,
      metalness: 0.58,
    });
  }
  if (role === 'grip') {
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.9,
      metalness: 0.08,
    });
  }
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.52,
    metalness: 0.38,
  });
}

function makeDeltaBadgeTexture(theme: NeonTheme): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // Subtle dark recessed plate sheen
    const bg = ctx.createRadialGradient(64, 62, 6, 64, 64, 58);
    bg.addColorStop(0, 'rgba(0, 232, 255, 0.22)');
    bg.addColorStop(0.55, 'rgba(180, 76, 255, 0.14)');
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Outer glowing inverted triangle (Neon Tech delta mark)
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.shadowColor = theme.secondaryHex;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = theme.secondaryHex;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(20, 26);
    ctx.lineTo(108, 26);
    ctx.lineTo(64, 104);
    ctx.closePath();
    ctx.stroke();

    // Crisp electric cyan inner triangle outline
    ctx.shadowColor = theme.primaryHex;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = theme.primaryHex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(31, 33);
    ctx.lineTo(97, 33);
    ctx.lineTo(64, 91);
    ctx.closePath();
    ctx.stroke();

    // Hot glowing white-cyan inner delta core
    ctx.fillStyle = '#E8FCFF';
    ctx.beginPath();
    ctx.moveTo(51, 45);
    ctx.lineTo(77, 45);
    ctx.lineTo(64, 69);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildEnergyCellGroup(
  theme: NeonTheme,
  disposables: { dispose: () => void }[]
): THREE.Group {
  const group = new THREE.Group();
  const capMat = new THREE.MeshStandardMaterial({
    color: '#465468',
    metalness: 0.86,
    roughness: 0.26,
  });
  const capEdgeMat = new THREE.MeshStandardMaterial({
    color: '#7B8FA8',
    metalness: 0.88,
    roughness: 0.22,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: theme.chassisDarkHex,
    metalness: 0.55,
    roughness: 0.5,
  });
  const plasmaCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#E8FFFF'),
  });
  const plasmaShellMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(theme.primaryHex),
    transparent: true,
    opacity: 0.72,
  });
  const cyanRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(theme.primaryHex),
  });
  const violetRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(theme.secondaryHex),
  });
  const badgeTex = makeDeltaBadgeTexture(theme);
  const badgeMat = new THREE.MeshBasicMaterial({
    map: badgeTex,
    transparent: true,
    depthWrite: false,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(theme.primaryHex),
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  disposables.push(
    capMat,
    capEdgeMat,
    darkMat,
    plasmaCoreMat,
    plasmaShellMat,
    cyanRingMat,
    violetRingMat,
    badgeTex,
    badgeMat,
    haloMat
  );

  // Inner bright white-cyan plasma core + frosted outer cyan glass cylinder
  const innerCoreGeo = new THREE.CylinderGeometry(1.15, 1.15, 5.8, 20);
  const coreGeo = new THREE.CylinderGeometry(2.0, 2.0, 6.2, 28);
  const haloGeo = new THREE.CylinderGeometry(2.35, 2.35, 5.9, 28);
  const topCapGeo = new THREE.CylinderGeometry(2.35, 2.68, 1.25, 16);
  const topLipGeo = new THREE.CylinderGeometry(1.85, 2.15, 0.42, 16);
  const botCapGeo = new THREE.CylinderGeometry(2.68, 2.35, 1.25, 16);
  const botLipGeo = new THREE.CylinderGeometry(2.15, 1.85, 0.42, 16);
  const botCenterGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.18, 16);
  const ringGeo = new THREE.TorusGeometry(2.58, 0.24, 12, 32);
  const strutGeo = new THREE.BoxGeometry(0.32, 6.1, 0.32);
  disposables.push(
    innerCoreGeo,
    coreGeo,
    haloGeo,
    topCapGeo,
    topLipGeo,
    botCapGeo,
    botLipGeo,
    botCenterGeo,
    ringGeo,
    strutGeo
  );

  group.add(new THREE.Mesh(innerCoreGeo, plasmaCoreMat));
  group.add(new THREE.Mesh(coreGeo, plasmaShellMat));
  group.add(new THREE.Mesh(haloGeo, haloMat));

  // Chamfered dark gunmetal top & bottom caps matching poster
  const topCap = new THREE.Mesh(topCapGeo, capMat);
  topCap.position.y = 3.55;
  group.add(topCap);

  const topLip = new THREE.Mesh(topLipGeo, capEdgeMat);
  topLip.position.y = 4.32;
  group.add(topLip);

  const botCap = new THREE.Mesh(botCapGeo, capMat);
  botCap.position.y = -3.55;
  group.add(botCap);

  const botLip = new THREE.Mesh(botLipGeo, capEdgeMat);
  botLip.position.y = -4.32;
  group.add(botLip);

  // Glowing violet ring at bottom + cyan collar ring at top
  const topRing = new THREE.Mesh(ringGeo, cyanRingMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 2.86;
  group.add(topRing);

  const botRing = new THREE.Mesh(ringGeo, violetRingMat);
  botRing.rotation.x = Math.PI / 2;
  botRing.position.y = -2.86;
  group.add(botRing);

  const botGlowDisk = new THREE.Mesh(botCenterGeo, violetRingMat);
  botGlowDisk.position.y = -4.48;
  group.add(botGlowDisk);

  // Sleek corner frame struts (45° offset so front/back faces showcase the delta badge cleanly)
  for (const angle of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    const strut = new THREE.Mesh(strutGeo, darkMat);
    strut.position.set(Math.cos(angle) * 2.18, 0, Math.sin(angle) * 2.18);
    strut.rotation.y = -angle;
    group.add(strut);
  }

  // Hero Neon Tech inverted triangle badge centered on front & back faces (angled toward default 3/4 camera)
  const heroBadgeGeo = new THREE.PlaneGeometry(2.65, 2.65);
  disposables.push(heroBadgeGeo);
  for (const ang of [Math.PI * 0.65, -Math.PI * 0.35]) {
    const badge = new THREE.Mesh(heroBadgeGeo, badgeMat);
    badge.position.set(Math.sin(ang) * 2.15, 0.04, Math.cos(ang) * 2.15);
    badge.rotation.y = ang;
    group.add(badge);
  }

  // Subtle hero tilt to mirror the poster canister
  group.rotation.z = -0.26;
  group.rotation.x = 0.14;

  return group;
}

function buildArmoryTableGroup(
  theme: NeonTheme,
  disposables: { dispose: () => void }[]
): { group: THREE.Group; holoRing: THREE.Mesh; holoCore: THREE.Mesh } {
  const group = new THREE.Group();

  const makeFaceTex = (face: 'top' | 'front' | 'side' | 'bottom') => {
    const c = renderArmoryTableFaceCanvas(theme, face);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    disposables.push(tex);
    return tex;
  };

  const sideMat = new THREE.MeshStandardMaterial({
    map: makeFaceTex('side'),
    roughness: 0.45,
    metalness: 0.55,
  });
  const topMat = new THREE.MeshStandardMaterial({
    map: makeFaceTex('top'),
    emissive: new THREE.Color(theme.primaryHex),
    emissiveIntensity: 0.32,
    roughness: 0.25,
    metalness: 0.65,
  });
  const botMat = new THREE.MeshStandardMaterial({
    map: makeFaceTex('bottom'),
    roughness: 0.65,
    metalness: 0.4,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: makeFaceTex('front'),
    emissive: new THREE.Color(theme.secondaryHex),
    emissiveIntensity: 0.2,
    roughness: 0.35,
    metalness: 0.6,
  });
  disposables.push(sideMat, topMat, botMat, frontMat);

  // BoxGeometry face order: +x, -x, +y, -y, +z, -z
  const blockGeo = new THREE.BoxGeometry(8, 8, 8);
  const blockMesh = new THREE.Mesh(blockGeo, [sideMat, sideMat, topMat, botMat, frontMat, sideMat]);
  blockMesh.position.y = -0.8;
  group.add(blockMesh);

  // Subtle corner clamp rails to give the block a richer workshop presence in the 3D showcase
  const railMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.85, roughness: 0.28 });
  const railGeo = new THREE.BoxGeometry(0.45, 8.2, 0.45);
  disposables.push(blockGeo, railMat, railGeo);
  for (const sx of [-4, 4]) {
    for (const sz of [-4, 4]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(sx, -0.8, sz);
      group.add(rail);
    }
  }

  // Hovering glowing hologram rings & plasma calibration core above the bench pad
  const ringGeo = new THREE.TorusGeometry(2.8, 0.14, 12, 36);
  const ringMat = new THREE.MeshBasicMaterial({
    color: theme.primaryHex,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const holoRing = new THREE.Mesh(ringGeo, ringMat);
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.y = 4.6;
  group.add(holoRing);

  const coreGeo = new THREE.OctahedronGeometry(1.15, 0);
  const coreMat = new THREE.MeshBasicMaterial({
    color: theme.secondaryHex,
    wireframe: true,
    transparent: true,
    opacity: 0.9,
  });
  const holoCore = new THREE.Mesh(coreGeo, coreMat);
  holoCore.position.y = 5.4;
  group.add(holoCore);

  disposables.push(ringGeo, ringMat, coreGeo, coreMat);
  return { group, holoRing, holoCore };
}

function ScopeAdsOverlay({
  scopeId,
  theme,
}: {
  scopeId: ScopeId;
  theme: NeonTheme;
}) {
  const scope = NEON_SCOPE_BY_ID[scopeId];
  const isThermal = scopeId === 'thermal';
  const isTac = scopeId === 'tactical';
  const isHolo = scopeId === 'holo';
  const accent = isThermal ? '#4ADE80' : theme.primaryHex;

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      {/* Vignette / Night-Vision Thermal Wash */}
      <div
        className="absolute inset-0"
        style={{
          background: isThermal
            ? 'radial-gradient(circle at center, rgba(16,185,129,0.08) 0%, rgba(4,40,22,0.52) 48%, rgba(2,10,8,0.92) 78%)'
            : isTac
              ? 'radial-gradient(circle at center, rgba(0,0,0,0) 34%, rgba(3,7,14,0.86) 68%)'
              : isHolo
                ? 'radial-gradient(circle at center, rgba(0,0,0,0) 44%, rgba(3,7,14,0.52) 86%)'
                : 'radial-gradient(circle at center, rgba(0,0,0,0) 56%, rgba(3,7,14,0.34) 100%)',
        }}
      />

      {/* Optic SVG Reticle */}
      <svg
        viewBox="0 0 400 260"
        className="relative w-full h-full max-w-[440px] max-h-[280px]"
        fill="none"
      >
        {(isTac || isThermal) && (
          <>
            <circle cx="200" cy="130" r="102" stroke={accent} strokeOpacity="0.6" strokeWidth="2.5" />
            <circle cx="200" cy="130" r="108" stroke="#020617" strokeOpacity="0.85" strokeWidth="8" />
            <line x1="98" y1="130" x2="178" y2="130" stroke={accent} strokeWidth="1.5" />
            <line x1="222" y1="130" x2="302" y2="130" stroke={accent} strokeWidth="1.5" />
            <line x1="200" y1="28" x2="200" y2="108" stroke={accent} strokeWidth="1.5" />
            <line x1="200" y1="152" x2="200" y2="232" stroke={accent} strokeWidth="1.5" />
            {/* Rangefinder mil ticks */}
            {[-48, -32, -16, 16, 32, 48].map((d) => (
              <line
                key={`x-${d}`}
                x1={200 + d}
                y1="125"
                x2={200 + d}
                y2="135"
                stroke={accent}
                strokeOpacity="0.85"
                strokeWidth="1.2"
              />
            ))}
            {[20, 40, 60].map((d) => (
              <line
                key={`y-${d}`}
                x1="194"
                y1={130 + d}
                x2="206"
                y2={130 + d}
                stroke={accent}
                strokeOpacity="0.8"
                strokeWidth="1.2"
              />
            ))}
          </>
        )}

        {isHolo && (
          <>
            <rect
              x="128"
              y="66"
              width="144"
              height="128"
              rx="18"
              stroke={accent}
              strokeOpacity="0.45"
              strokeWidth="2"
            />
            <circle cx="200" cy="130" r="22" stroke={accent} strokeWidth="2" strokeDasharray="8 6" />
            <line x1="168" y1="130" x2="188" y2="130" stroke={accent} strokeWidth="2" />
            <line x1="212" y1="130" x2="232" y2="130" stroke={accent} strokeWidth="2" />
            <line x1="200" y1="98" x2="200" y2="116" stroke={accent} strokeWidth="2" />
          </>
        )}

        {scopeId === 'iron' && (
          <>
            <line x1="184" y1="130" x2="195" y2="130" stroke="#F8FAFC" strokeWidth="2" />
            <line x1="205" y1="130" x2="216" y2="130" stroke="#F8FAFC" strokeWidth="2" />
            <line x1="200" y1="136" x2="200" y2="148" stroke="#F8FAFC" strokeWidth="2" />
          </>
        )}

        <circle cx="200" cy="130" r={isHolo ? 3 : 2.2} fill={isThermal ? '#86EFAC' : accent} />
      </svg>

      {/* Bottom minimal optic readout */}
      <div
        className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-mono tracking-wider"
        style={{ color: accent }}
      >
        <span>{scope.name.toUpperCase()} · {scope.zoomLabel}</span>
        <span>{isThermal ? 'THERMAL NV ACTIVE' : `FOV ${scope.fovDeg}°`}</span>
      </div>
    </div>
  );
}

interface FxSpark {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export function NeonWeaponViewport3D({
  previewKind,
  weapon,
  theme,
  loadout,
  autoSpin,
  fireSignal,
  scopeAdsOpen,
  enableWorldFx,
}: NeonWeaponViewport3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoSpinRef = useRef(autoSpin);
  const firePulseRef = useRef(0);
  const lastFireSigRef = useRef(fireSignal);
  const scopeAdsRef = useRef(scopeAdsOpen);
  const enableWorldFxRef = useRef(enableWorldFx);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    scopeAdsRef.current = scopeAdsOpen;
  }, [scopeAdsOpen]);

  useEffect(() => {
    enableWorldFxRef.current = enableWorldFx;
  }, [enableWorldFx]);

  useEffect(() => {
    if (fireSignal !== lastFireSigRef.current) {
      lastFireSigRef.current = fireSignal;
      firePulseRef.current = 1.0;
    }
  }, [fireSignal]);

  const loadoutKey = `${loadout.scope}|${loadout.showGlowCore !== false ? 'gc1' : 'gc0'}|${[...loadout.attachments].sort().join(',')}`;
  const isWeaponMode = previewKind === 'weapon' && weapon !== null;
  const activeScope = NEON_SCOPE_BY_ID[loadout.scope];

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(240, container.clientWidth || 640);
    const height = Math.max(220, container.clientHeight || 340);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070B13');
    scene.fog = new THREE.Fog('#070B13', 38, 88);

    const baseFov = 34;
    const camera = new THREE.PerspectiveCamera(baseFov, width / height, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    scene.add(new THREE.HemisphereLight('#8EC5FF', '#0C111B', 0.72));
    const key = new THREE.DirectionalLight('#FFFFFF', 2.0);
    key.position.set(16, 22, 18);
    scene.add(key);

    const neonRim = new THREE.PointLight(theme.primaryHex, 28, 45, 1.5);
    neonRim.position.set(-10, 6, -12);
    scene.add(neonRim);

    const accentRim = new THREE.PointLight(theme.secondaryHex, 22, 42, 1.5);
    accentRim.position.set(12, -2, 10);
    scene.add(accentRim);

    const grid = new THREE.GridHelper(44, 22, theme.primaryHex, '#132030');
    grid.position.y = -7.2;
    if (Array.isArray(grid.material)) {
      grid.material.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.28;
      });
    } else {
      grid.material.transparent = true;
      grid.material.opacity = 0.28;
    }
    scene.add(grid);

    const rootPivot = new THREE.Group();
    scene.add(rootPivot);
    const modelGroup = new THREE.Group();
    rootPivot.add(modelGroup);

    const disposables: { dispose: () => void }[] = [];
    const muzzleTip = new THREE.Vector3(0, 1.2, -14);
    let maxSpan = 16;
    let holoRing: THREE.Mesh | null = null;
    let holoCore: THREE.Mesh | null = null;

    if (previewKind === 'weapon' && weapon) {
      const atlas = renderWeaponSwatchTexture(theme);
      const mats: Record<GunCubeRole, THREE.Material> = {
        chassis: makeTileMaterial(atlas, 'chassis', theme),
        dark: makeTileMaterial(atlas, 'dark', theme),
        neon: makeTileMaterial(atlas, 'neon', theme),
        accent: makeTileMaterial(atlas, 'accent', theme),
        metal: makeTileMaterial(atlas, 'metal', theme),
        vent: makeTileMaterial(atlas, 'vent', theme),
        glass: makeTileMaterial(atlas, 'glass', theme),
        grip: makeTileMaterial(atlas, 'grip', theme),
      };
      for (const m of Object.values(mats)) {
        disposables.push(m);
        if ('map' in m && m.map instanceof THREE.Texture) {
          disposables.push(m.map);
        }
      }

      const neonHaloMat = new THREE.MeshBasicMaterial({
        color: theme.primaryHex,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const accentHaloMat = new THREE.MeshBasicMaterial({
        color: theme.secondaryHex,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const weaponBadgeTex = makeDeltaBadgeTexture(theme);
      const weaponBadgeMat = new THREE.MeshBasicMaterial({
        map: weaponBadgeTex,
        transparent: true,
        depthWrite: false,
      });
      disposables.push(neonHaloMat, accentHaloMat, weaponBadgeTex, weaponBadgeMat);

      const cubes = buildWeaponLoadoutCubes(weapon, loadout);
      const box = new THREE.Box3();
      let minZ = Infinity;
      for (const c of cubes) {
        const [sx, sy, sz] = c.size;
        const geo = new THREE.BoxGeometry(sx, sy, sz);
        disposables.push(geo);
        const mesh = new THREE.Mesh(geo, mats[c.role]);

        if (c.role === 'neon' || c.role === 'accent') {
          const haloGeo = new THREE.BoxGeometry(sx + 0.24, sy + 0.24, sz + 0.24);
          disposables.push(haloGeo);
          const halo = new THREE.Mesh(haloGeo, c.role === 'neon' ? neonHaloMat : accentHaloMat);
          mesh.add(halo);
        }

        // Flush Neon Tech inverted triangle delta emblem on both sides of badge_plate
        if (c.name === 'badge_plate') {
          const badgeSide = Math.min(sy, sz) * 0.88;
          const badgeGeo = new THREE.PlaneGeometry(badgeSide, badgeSide);
          disposables.push(badgeGeo);

          const leftBadge = new THREE.Mesh(badgeGeo, weaponBadgeMat);
          leftBadge.position.set(-sx * 0.5 - 0.04, 0, 0);
          leftBadge.rotation.y = -Math.PI / 2;
          mesh.add(leftBadge);

          const rightBadge = new THREE.Mesh(badgeGeo, weaponBadgeMat);
          rightBadge.position.set(sx * 0.5 + 0.04, 0, 0);
          rightBadge.rotation.y = Math.PI / 2;
          mesh.add(rightBadge);
        }

        const cx = c.origin[0] + sx * 0.5;
        const cy = c.origin[1] + sy * 0.5;
        const cz = c.origin[2] + sz * 0.5;

        if (c.rotation) {
          const piv = new THREE.Group();
          const px = c.pivot ? c.pivot[0] : cx;
          const py = c.pivot ? c.pivot[1] : cy;
          const pz = c.pivot ? c.pivot[2] : cz;
          piv.position.set(px, py, pz);
          piv.rotation.set(
            THREE.MathUtils.degToRad(c.rotation[0]),
            THREE.MathUtils.degToRad(c.rotation[1]),
            THREE.MathUtils.degToRad(c.rotation[2])
          );
          mesh.position.set(cx - px, cy - py, cz - pz);
          piv.add(mesh);
          modelGroup.add(piv);
        } else {
          mesh.position.set(cx, cy, cz);
          modelGroup.add(mesh);
        }

        if (c.origin[2] < minZ) {
          minZ = c.origin[2];
          muzzleTip.set(0, cy, minZ - 0.5);
        }
      }

      modelGroup.updateMatrixWorld(true);
      box.setFromObject(modelGroup);
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);
      modelGroup.position.sub(center);
      muzzleTip.sub(center);
      maxSpan = Math.max(size.x, size.y, size.z, 10);
    } else if (previewKind === 'armory_table') {
      const built = buildArmoryTableGroup(theme, disposables);
      modelGroup.add(built.group);
      holoRing = built.holoRing;
      holoCore = built.holoCore;
      maxSpan = 13;
    } else {
      const cell = buildEnergyCellGroup(theme, disposables);
      modelGroup.add(cell);
      maxSpan = 12;
    }

    // Persistent laser sight beam when attachment is equipped
    const hasLaser = isWeaponMode && loadout.attachments.includes('laser_sight');
    const laserLen = 22;
    const laserGeo = new THREE.CylinderGeometry(0.055, 0.055, laserLen, 6, 1, true);
    laserGeo.rotateX(Math.PI / 2);
    const laserMat = new THREE.MeshBasicMaterial({
      color: theme.secondaryHex,
      transparent: true,
      opacity: hasLaser ? 0.72 : 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const laserMesh = new THREE.Mesh(laserGeo, laserMat);
    laserMesh.position.set(muzzleTip.x, muzzleTip.y - 0.9, muzzleTip.z - laserLen * 0.5 + 1.5);
    modelGroup.add(laserMesh);
    disposables.push(laserGeo, laserMat);

    // Muzzle tracer laser beam on "Test Fire"
    const isSuppressed = isWeaponMode && loadout.attachments.includes('suppressor');
    const beamLen = 28;
    const beamGeo = new THREE.CylinderGeometry(isSuppressed ? 0.14 : 0.24, isSuppressed ? 0.24 : 0.42, beamLen, 10, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: weapon?.scopeZoom || loadout.attachments.includes('overcharge_core') ? theme.secondaryHex : theme.primaryHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(muzzleTip.x, muzzleTip.y, muzzleTip.z - beamLen * 0.5);
    modelGroup.add(beamMesh);
    disposables.push(beamGeo, beamMat);

    // Muzzle flash star sphere
    const flashGeo = new THREE.SphereGeometry(isSuppressed ? 0.75 : 1.4, 14, 14);
    const flashMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flashMesh = new THREE.Mesh(flashGeo, flashMat);
    flashMesh.position.copy(muzzleTip);
    modelGroup.add(flashMesh);
    disposables.push(flashGeo, flashMat);

    // Expanding shockwave ring FX (Scattergun / Rail Sniper / Overcharge)
    const ringGeo = new THREE.TorusGeometry(0.9, 0.14, 8, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: theme.secondaryHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(ringGeo, ringMat);
    shockRing.position.set(muzzleTip.x, muzzleTip.y, muzzleTip.z - 0.8);
    modelGroup.add(shockRing);
    disposables.push(ringGeo, ringMat);

    // Ejected glowing shell casing FX
    const shellGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.8, 8);
    shellGeo.rotateZ(Math.PI / 2);
    const shellMat = new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: new THREE.Color(theme.primaryHex),
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.25,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.visible = false;
    modelGroup.add(shellMesh);
    disposables.push(shellGeo, shellMat);

    const shellVel = new THREE.Vector3();
    let shellLife = 0;

    // Pooled sparks & smoke puffs for Test Fire world realism
    const sparkGeo = new THREE.BoxGeometry(0.16, 0.16, 0.55);
    const smokeGeo = new THREE.SphereGeometry(0.5, 8, 8);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: theme.primaryHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const smokeMat = new THREE.MeshBasicMaterial({
      color: '#94A3B8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    disposables.push(sparkGeo, smokeGeo, sparkMat, smokeMat);

    const sparks: FxSpark[] = [];
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(sparkGeo, sparkMat);
      m.visible = false;
      modelGroup.add(m);
      sparks.push({ mesh: m, vel: new THREE.Vector3(), life: 0 });
    }
    const smokePuffs: FxSpark[] = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat);
      m.visible = false;
      modelGroup.add(m);
      smokePuffs.push({ mesh: m, vel: new THREE.Vector3(), life: 0 });
    }

    // Floating ambient neon dust motes
    const moteCount = 42;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 34;
      motePos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: theme.primaryHex,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);
    disposables.push(moteGeo, moteMat);

    const camDist = previewKind === 'weapon' ? maxSpan * 1.18 + 6 : previewKind === 'armory_table' ? 21 : 19;
    camera.position.set(camDist * 0.88, camDist * 0.34, -camDist * 0.48);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 8;
    controls.maxDistance = 54;
    controls.target.set(0, previewKind === 'armory_table' ? 0.6 : 0, 0);
    controls.update();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(220, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    let prevFire = 0;
    const startTime = performance.now();

    const triggerWorldBurst = () => {
      if (!enableWorldFxRef.current) return;
      for (const s of sparks) {
        s.mesh.position.copy(muzzleTip);
        s.vel.set(
          (Math.random() - 0.5) * 0.55,
          (Math.random() - 0.3) * 0.55,
          -0.4 - Math.random() * 0.8
        );
        s.life = 1.0;
        s.mesh.visible = true;
      }
      for (const p of smokePuffs) {
        p.mesh.position.copy(muzzleTip);
        p.mesh.scale.setScalar(0.5);
        p.vel.set(
          (Math.random() - 0.5) * 0.14,
          0.08 + Math.random() * 0.16,
          -0.1 - Math.random() * 0.18
        );
        p.life = 1.0;
        p.mesh.visible = true;
      }
      shellMesh.position.set(muzzleTip.x + 1.2, muzzleTip.y + 0.6, muzzleTip.z * 0.25);
      shellVel.set(0.28 + Math.random() * 0.1, 0.34, 0.12);
      shellLife = 1.0;
      shellMesh.visible = true;
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startTime) * 0.001;

      rootPivot.position.y = Math.sin(elapsed * 1.9) * 0.32;
      if (autoSpinRef.current && !(isWeaponMode && scopeAdsRef.current)) {
        rootPivot.rotation.y += 0.0055;
      }

      if (holoRing && holoCore) {
        holoRing.rotation.z = elapsed * 0.9;
        holoCore.rotation.y = elapsed * 1.3;
        holoCore.rotation.x = Math.sin(elapsed * 1.1) * 0.4;
      }

      // Smooth FOV zoom for ADS scope switching
      const targetFov = isWeaponMode && scopeAdsRef.current ? Math.max(12, activeScope.fovDeg * 0.52) : baseFov;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * 0.14;
        camera.updateProjectionMatrix();
      }

      if (firePulseRef.current > prevFire + 0.2 && isWeaponMode) {
        triggerWorldBurst();
      }

      if (firePulseRef.current > 0.01) {
        firePulseRef.current *= 0.92;
        const p = firePulseRef.current;
        modelGroup.position.z = Math.max(0, p * (isSuppressed ? 0.65 : 1.15));
        modelGroup.rotation.x = -p * (isSuppressed ? 0.035 : 0.07);
        beamMat.opacity = Math.min(isSuppressed ? 0.52 : 0.96, p * 1.45);
        beamMesh.scale.set(0.75 + p * 0.95, 0.75 + p * 0.95, 1);
        flashMat.opacity = Math.min(isSuppressed ? 0.55 : 1, p * 1.4);
        const fs = 0.65 + p * 1.3;
        flashMesh.scale.set(fs, fs, fs);
        const showRing =
          enableWorldFxRef.current &&
          (weapon?.id === 'ion_scattergun' ||
            weapon?.id === 'rail_sniper' ||
            loadout.attachments.includes('overcharge_core'));
        if (showRing) {
          ringMat.opacity = Math.min(0.9, p * 1.25);
          const rs = 0.8 + (1 - p) * 4.2;
          shockRing.scale.set(rs, rs, 1);
        } else {
          ringMat.opacity = 0;
        }
        neonRim.intensity = 28 + p * 55;
      } else {
        firePulseRef.current = 0;
        beamMat.opacity = 0;
        flashMat.opacity = 0;
        ringMat.opacity = 0;
        neonRim.intensity = 26 + Math.sin(elapsed * 3.2) * 5;
        modelGroup.rotation.x = 0;
      }
      prevFire = firePulseRef.current;

      // Update spark streaks
      let anySpark = false;
      for (const s of sparks) {
        if (s.life > 0.02) {
          anySpark = true;
          s.life *= 0.89;
          s.mesh.position.add(s.vel);
          s.vel.y -= 0.018;
          s.mesh.lookAt(s.mesh.position.clone().add(s.vel));
        } else {
          s.mesh.visible = false;
        }
      }
      sparkMat.opacity = anySpark ? 0.9 : 0;

      // Update drifting muzzle smoke puffs
      let anySmoke = false;
      for (const p of smokePuffs) {
        if (p.life > 0.03) {
          anySmoke = true;
          p.life *= 0.95;
          p.mesh.position.add(p.vel);
          p.mesh.scale.setScalar(0.5 + (1 - p.life) * 2.1);
        } else {
          p.mesh.visible = false;
        }
      }
      smokeMat.opacity = anySmoke ? 0.24 : 0;

      // Update ejected brass/neon shell casing
      if (shellLife > 0.02) {
        shellLife *= 0.94;
        shellMesh.position.add(shellVel);
        shellVel.y -= 0.026;
        shellMesh.rotation.x += 0.35;
        shellMesh.rotation.z += 0.22;
      } else {
        shellMesh.visible = false;
      }

      motes.rotation.y = elapsed * 0.04;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      for (const d of disposables) d.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [previewKind, weapon, theme, loadoutKey, isWeaponMode, activeScope.fovDeg]);

  const ariaName =
    previewKind === 'armory_table'
      ? 'Armory Workbench block'
      : previewKind === 'weapon' && weapon
        ? weapon.name
        : 'Neon Energy Cell';

  return (
    <div className="relative w-full h-full min-h-[290px] sm:min-h-[340px]">
      <div
        ref={containerRef}
        aria-label={`Interactive 3D preview of ${ariaName}`}
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
      />
      {isWeaponMode && scopeAdsOpen && (
        <ScopeAdsOverlay scopeId={loadout.scope} theme={theme} />
      )}
    </div>
  );
}
