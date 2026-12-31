import { useEffect, useMemo, useRef, useState } from 'react';
import { HexavoraLogo } from './components/HexavoraLogo';
import {
  ArrowLeftRight,
  BookOpen,
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Disc3,
  Download,
  FlaskConical,
  Hexagon,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  Paintbrush,
  Palette,
  Pickaxe,
  RotateCcw,
  Save,
  Shield,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import {
  MINECRAFT_BLOCKS,
  MONO_BLOCK_PRESETS,
  PALETTE_PRESETS,
  RARE_SURVIVAL_BLOCK_IDS,
  SPECIALTY_BLOCK_IDS,
  type BlockCategory,
  type PalettePresetId,
} from './mc/palette';
import {
  MAX_DEPTH_BLOCKS,
  MAX_WIDTH_BLOCKS,
  remapGridBlocks,
  voxelizeImage,
  type BuildMode,
  type FacingDirection,
  type MonoPattern,
  type RawImageBuffer,
  type StatueSculptStyle,
  type TerrainStyle,
} from './mc/voxelizer';
import {
  TERRAIN_STYLE_OPTIONS,
  validateTerrainGrid,
} from './mc/terrainEngine';
import {
  applyImageAdjustments,
  DEFAULT_IMAGE_ADJUSTMENTS,
  hasActiveAdjustments,
  type ImageAdjustments,
} from './mc/imageAdjust';
import {
  bufferToDataUrl,
  bufferToPackIconBytes,
  loadImageFile,
  SAMPLE_TEMPLATES,
} from './mc/samples';
import {
  readStoredGameCompat,
  writeStoredGameCompat,
  type GameCompatMode,
} from './mc/compat';
import { buildMcPack, type BuiltMcPack } from './mc/mcpack';
import { sanitizeNamespace, sanitizeSlug } from './mc/mcfunction';
import { VoxelViewport3D, type LightingPreset } from './components/VoxelViewport3D';
import { BlueprintView2D } from './components/BlueprintView2D';
import { PalettePanel } from './components/PalettePanel';
import { GuidePanel } from './components/GuidePanel';
import {
  buildHexBasePack,
  DEFAULT_HEX_BASE_CONFIG,
  type BuiltHexBasePack,
  type HexBaseConfig,
} from './mc/hexbase';
import { HexBasePanel } from './components/HexBasePanel';
import { HexShowcasePanel } from './components/HexShowcasePanel';
import { PaintingsPanel } from './components/PaintingsPanel';
import { NeonArsenalPanel } from './components/NeonArsenalPanel';
import { AllHarvestPanel } from './components/AllHarvestPanel';
import { CustomMusicPanel } from './components/CustomMusicPanel';
import { ChakraSystemPanel } from './components/ChakraSystemPanel';
import { CustomWorldsPanel } from './components/CustomWorldsPanel';
import { HomeHub } from './components/HomeHub';
import { EditionPicker, type AppEdition } from './components/EditionPicker';
import { JavaWorkspace } from './components/JavaWorkspace';
import type { MythicDungeonId } from './mc/mythicDungeons';
import type { BuiltCitadel } from './mc/hexCitadels';
import { MultiPhotoPanel } from './components/MultiPhotoPanel';
import { GalleryModal } from './components/GalleryModal';
import {
  getResolvedGalleryItems,
  loadGalleryItemAsBuffer,
  type ResolvedGalleryItem,
} from './mc/galleryAssets';
import { ExportModal } from './components/ExportModal';
import { DeviceTierSwitcher } from './components/DeviceTierSwitcher';
import { AdminDesignDrawer } from './components/AdminDesignDrawer';
import { AccessGate } from './components/AccessGate';
import { useAccess } from './ui/AccessContext';
import { AnnouncementBanner, UiDesignLayerSlot } from './components/UiDesignLayers';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { useDeviceTheme } from './ui/ThemeContext';
import { useDesign } from './ui/DesignContext';
import {
  applyLayoutPreset,
  buildCompiledLayer,
  LAYER_ACCENT_COLORS,
  mergeCompiledLayers,
  type MergeOverlapMode,
  type SceneLayer,
  type SceneLayoutPreset,
} from './mc/sceneMerger';
import {
  autoArrangeExistingLayers,
  createPrefabLayer,
  createStarterBuilderLayers,
  generateAutoPresetLayers,
  getBaseDeckY,
  type AutoCreatePresetId,
} from './mc/sceneComposer';
import { PREFAB_BY_ID, type PrefabId } from './mc/prefabs';
import { applyAiActionsToLayers, type AiBuilderAction } from './mc/aiTools';
import { useAuth } from './firebase/AuthContext';
import {
  adminLayerDocToSceneLayer,
  canEditLayer,
  createCloudAdminLayer,
  sceneLayerToAdminInput,
  updateCloudAdminLayer,
  type AdminLayerDoc,
} from './firebase/adminLayers';

type AppTab = 'studio' | 'merger' | 'hexbase' | 'palette' | 'guide';
type MainSection = 'home' | 'building' | 'painting' | 'addons' | 'worlds' | 'development';
type AddonTool = 'neon_guns' | 'allharvest' | 'custom_music';

const BUILD_MODES: { id: BuildMode; label: string }[] = [
  { id: 'wall', label: 'Wall' },
  { id: 'floor', label: 'Floor' },
  { id: 'relief', label: 'Relief' },
  { id: 'statue', label: 'Statue' },
  { id: 'terrain', label: 'Terrain' },
];

const FACINGS: { id: FacingDirection; label: string }[] = [
  { id: 'south', label: 'South +Z' },
  { id: 'north', label: 'North -Z' },
  { id: 'east', label: 'East +X' },
  { id: 'west', label: 'West -X' },
];

interface LoadedSource {
  id: string;
  label: string;
  buffer: RawImageBuffer;
  previewUrl: string;
  originalWidth: number;
  originalHeight: number;
  isSample: boolean;
}

const SAVED_BUILDS_KEY = 'blocksmith_saved_builds_v1';

interface SavedBuildRecord {
  id: string;
  name: string;
  savedAt: number;
  sampleId: string | null;
  mode: BuildMode;
  width: number;
  depth: number;
  facing: FacingDirection;
  alphaThreshold: number;
  dither: boolean;
  hollow: boolean;
  invertDepth: boolean;
  smoothHeight: boolean;
  addPedestal: boolean;
  sculptStyle?: StatueSculptStyle;
  sculptDetail?: number;
  monoBlockId?: string | null;
  monoPattern?: MonoPattern;
  monoThreshold?: number;
  monoBacking?: boolean;
  adjustments: ImageAdjustments;
  palettePreset: PalettePresetId;
  enabledCategories: BlockCategory[];
  disabledBlockIds: string[];
  blockSwaps: Record<string, string>;
  namespace: string;
  packDesc: string;
  dimensionsLabel: string;
  blockCount: number;
  uploadedPreviewUrl?: string;
}

function readSavedBuilds(): SavedBuildRecord[] {
  try {
    const raw = window.localStorage.getItem(SAVED_BUILDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedBuildRecord[]) : [];
  } catch {
    return [];
  }
}

function writeSavedBuilds(records: SavedBuildRecord[]): boolean {
  try {
    window.localStorage.setItem(SAVED_BUILDS_KEY, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

export default function App() {
  const { resolvedTier } = useDeviceTheme();
  const { activeConfig, openDesigner, hasDraftChanges } = useDesign();
  const { isAdmin } = useAuth();
  const { session: accessSession, isDeveloper, hasDevSectionAccess, lock } = useAccess();
  const canEditUi = isAdmin || isDeveloper;
  const [edition, setEdition] = useState<'choose' | AppEdition>('choose');
  const [mainSection, setMainSection] = useState<MainSection>('home');
  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  const [addonTool, setAddonTool] = useState<AddonTool>('neon_guns');
  const [focusMythicDungeon, setFocusMythicDungeon] = useState<{ id: MythicDungeonId; seq: number } | null>(null);
  const [cloudAdminLayers, setCloudAdminLayers] = useState<AdminLayerDoc[]>([]);
  const [hexConfig, setHexConfig] = useState<HexBaseConfig>(DEFAULT_HEX_BASE_CONFIG);
  const [hexSubView, setHexSubView] = useState<'citadels' | 'classic'>('citadels');
  const navigateFromDesignTab = (tab: AppTab) => {
    setMainSection('building');
    setActiveTab(tab);
  };
  const [gameCompat, setGameCompatState] = useState<GameCompatMode>(() => readStoredGameCompat());
  const setGameCompat = (next: GameCompatMode) => {
    setGameCompatState(next);
    writeStoredGameCompat(next);
  };
  const [builtHexPack, setBuiltHexPack] = useState<BuiltHexBasePack | null>(null);
  const [buildingHexPack, setBuildingHexPack] = useState(false);
  const [exportingCitadel, setExportingCitadel] = useState(false);
  const [hexExportError, setHexExportError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [showGridFloor, setShowGridFloor] = useState(true);

  // Precompute sample previews once
  const sampleItems = useMemo(() => {
    return SAMPLE_TEMPLATES.map((tpl) => {
      const buffer = tpl.render();
      return {
        tpl,
        buffer,
        previewUrl: bufferToDataUrl(buffer, tpl.id === 'emerald_face' ? 8 : 4),
      };
    });
  }, []);

  const galleryPhotoItems = useMemo(
    () => getResolvedGalleryItems().filter((item) => item.sourceKind === 'photo'),
    []
  );
  const [galleryModalMode, setGalleryModalMode] = useState<'studio' | 'scene' | null>(null);

  // Initialize studio immediately with Castle Crest so 3D viewport is rich on first paint
  const [source, setSource] = useState<LoadedSource>(() => {
    const first = sampleItems[0];
    return {
      id: first.tpl.id,
      label: first.tpl.name,
      buffer: first.buffer,
      previewUrl: first.previewUrl,
      originalWidth: first.buffer.width,
      originalHeight: first.buffer.height,
      isSample: true,
    };
  });

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Structure conversion options
  const [mode, setMode] = useState<BuildMode>('wall');
  const [width, setWidth] = useState<number>(32);
  const [depth, setDepth] = useState<number>(2);
  const [facing, setFacing] = useState<FacingDirection>('south');
  const [alphaThreshold, setAlphaThreshold] = useState<number>(128);
  const [dither, setDither] = useState<boolean>(false);
  const [hollow, setHollow] = useState<boolean>(true);
  const [invertDepth, setInvertDepth] = useState<boolean>(false);
  const [smoothHeight, setSmoothHeight] = useState<boolean>(true);
  const [addPedestal, setAddPedestal] = useState<boolean>(true);
  const [sculptStyle, setSculptStyle] = useState<StatueSculptStyle>('cinematic');
  const [sculptDetail, setSculptDetail] = useState<number>(68);
  const [terrainStyle, setTerrainStyle] = useState<TerrainStyle>('spot');
  const [terrainSmooth, setTerrainSmooth] = useState<number>(60);
  const [terrainWaterLevel, setTerrainWaterLevel] = useState<number>(24);
  const [terrainStrata, setTerrainStrata] = useState<boolean>(true);
  const [terrainTrees, setTerrainTrees] = useState<boolean>(true);
  const [terrainTrimSky, setTerrainTrimSky] = useState<boolean>(true);
  const [terrainSeed, setTerrainSeed] = useState<number>(0);

  // One-click Undo snapshot when applying a gallery item over the current build
  const [galleryUndo, setGalleryUndo] = useState<{
    previousLabel: string;
    appliedLabel: string;
    source: typeof source;
    packName: string;
    mode: BuildMode;
    width: number;
    depth: number;
    terrainStyle: TerrainStyle;
    terrainWaterLevel: number;
    terrainTrees: boolean;
    terrainStrata: boolean;
    terrainTrimSky: boolean;
    terrainSeed: number;
  } | null>(null);

  // Single-block sculpture controls (e.g. 100% End Rod holographic statue)
  const [monoBlockId, setMonoBlockId] = useState<string | null>(null);
  const [monoPattern, setMonoPattern] = useState<MonoPattern>('light_sculpt');
  const [monoThreshold, setMonoThreshold] = useState<number>(22);
  const [monoBacking, setMonoBacking] = useState<boolean>(false);
  const [requestedLighting, setRequestedLighting] = useState<
    { preset: LightingPreset; seq: number } | undefined
  >(undefined);

  // Image pre-processing adjustments
  const [adjustments, setAdjustments] = useState<ImageAdjustments>(DEFAULT_IMAGE_ADJUSTMENTS);
  const [adjustOpen, setAdjustOpen] = useState<boolean>(false);

  // Palette controls
  const [palettePreset, setPalettePreset] = useState<PalettePresetId>('all');
  const [enabledCategories, setEnabledCategories] = useState<BlockCategory[]>([
    'concrete',
    'wool',
    'terracotta',
    'wood',
    'stone',
    'natural',
  ]);
  const [disabledBlockIds, setDisabledBlockIds] = useState<Set<string>>(() => new Set());
  const [blockSwaps, setBlockSwaps] = useState<Record<string, string>>({});

  // Pack metadata
  const [packName, setPackName] = useState<string>('Castle Crest');
  const [namespace, setNamespace] = useState<string>('blocksmith');
  const [packDesc, setPackDesc] = useState<string>(
    'Created with Hexavora — run /structure load or /function to place in MCPE.'
  );
  const [metaOpen, setMetaOpen] = useState<boolean>(false);

  // Local saved build presets
  const [savedBuilds, setSavedBuilds] = useState<SavedBuildRecord[]>(() => readSavedBuilds());
  const [savedOpen, setSavedOpen] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // 3D Builder (Multi-Photo + Modular Prefabs) state — opens with user's Hex Base example
  const initialBuilderRef = useRef<SceneLayer[] | null>(null);
  if (initialBuilderRef.current === null) {
    initialBuilderRef.current = createStarterBuilderLayers();
  }
  const [mergerLayers, setMergerLayers] = useState<SceneLayer[]>(() => initialBuilderRef.current!);
  const mergerLayersRef = useRef<SceneLayer[]>(mergerLayers);
  mergerLayersRef.current = mergerLayers;
  const [selectedMergerLayerId, setSelectedMergerLayerId] = useState<string | null>(
    () => initialBuilderRef.current![1]?.id ?? initialBuilderRef.current![0]?.id ?? null
  );
  const [historyPast, setHistoryPast] = useState<SceneLayer[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<SceneLayer[][]>([]);
  const lastHistoryAtRef = useRef<number>(0);
  const [fitSignal, setFitSignal] = useState<number>(0);
  const [mergeOverlapMode, setMergeOverlapMode] = useState<MergeOverlapMode>('top_wins');
  const [mergerSceneName, setMergerSceneName] = useState<string>('Hex Base Starter');
  const [mergerUploadError, setMergerUploadError] = useState<string | null>(null);

  // Export modal state
  const [exportOpen, setExportOpen] = useState(false);
  const [exportSource, setExportSource] = useState<'studio' | 'merger'>('studio');
  const [builtPack, setBuiltPack] = useState<BuiltMcPack | null>(null);
  const [buildingPack, setBuildingPack] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);

  const activeBlocks = useMemo(() => {
    const standardPool = MINECRAFT_BLOCKS.filter((b) => !SPECIALTY_BLOCK_IDS.has(b.id));
    const filtered = standardPool.filter(
      (b) => enabledCategories.includes(b.category) && !disabledBlockIds.has(b.id)
    );
    return filtered.length > 0 ? filtered : standardPool;
  }, [enabledCategories, disabledBlockIds]);

  const adjustedBuffer = useMemo(
    () => applyImageAdjustments(source.buffer, adjustments),
    [source.buffer, adjustments]
  );

  const adjustedPreviewUrl = useMemo(() => {
    if (!hasActiveAdjustments(adjustments)) return source.previewUrl;
    if (typeof document === 'undefined') return source.previewUrl;
    try {
      return bufferToDataUrl(adjustedBuffer, adjustedBuffer.width <= 48 ? 4 : 1);
    } catch {
      return source.previewUrl;
    }
  }, [adjustedBuffer, adjustments, source.previewUrl]);

  const baseGrid = useMemo(() => {
    return voxelizeImage(adjustedBuffer, activeBlocks, {
      mode,
      width,
      depth,
      facing,
      alphaThreshold,
      dither,
      hollow,
      invertDepth,
      smoothHeight,
      addPedestal,
      sculptStyle,
      sculptDetail,
      monoBlockId,
      monoPattern,
      monoThreshold,
      monoBacking,
      terrainStyle,
      terrainSmooth,
      terrainWaterLevel,
      terrainStrata,
      terrainTrees,
      terrainTrimSky,
      terrainSeed,
    });
  }, [
    adjustedBuffer,
    activeBlocks,
    mode,
    width,
    depth,
    facing,
    alphaThreshold,
    dither,
    hollow,
    invertDepth,
    smoothHeight,
    addPedestal,
    sculptStyle,
    sculptDetail,
    monoBlockId,
    monoPattern,
    monoThreshold,
    monoBacking,
    terrainStyle,
    terrainSmooth,
    terrainWaterLevel,
    terrainStrata,
    terrainTrees,
    terrainTrimSky,
    terrainSeed,
  ]);

  const grid = useMemo(
    () => remapGridBlocks(baseGrid, blockSwaps),
    [baseGrid, blockSwaps]
  );

  const terrainValidation = useMemo(
    () => (mode === 'terrain' ? validateTerrainGrid(grid) : null),
    [grid, mode]
  );

  // Compile & merge Multi-Photo layers when viewing Building -> Builder or exporting merged scene
  const mergerActive =
    (mainSection === 'building' && activeTab === 'merger') ||
    (exportOpen && exportSource === 'merger');
  const compiledMergerLayers = useMemo(() => {
    if (!mergerActive) return [];
    return mergerLayers.map((layer) => buildCompiledLayer(layer, activeBlocks));
  }, [mergerActive, mergerLayers, activeBlocks]);

  const mergedScene = useMemo(
    () => mergeCompiledLayers(compiledMergerLayers, mergeOverlapMode),
    [compiledMergerLayers, mergeOverlapMode]
  );

  const [maxLayer, setMaxLayer] = useState<number>(() => grid.sizeY);
  const prevSizeYRef = useRef<number>(grid.sizeY);

  useEffect(() => {
    if (prevSizeYRef.current !== grid.sizeY) {
      prevSizeYRef.current = grid.sizeY;
      setMaxLayer(grid.sizeY);
    } else if (maxLayer > grid.sizeY) {
      setMaxLayer(grid.sizeY);
    }
  }, [grid.sizeY, maxLayer]);

  const swapCount = Object.keys(blockSwaps).length;
  const adjustmentsActive = hasActiveAdjustments(adjustments);

  const currentSlug = sanitizeSlug(packName, 'structure');
  const currentNamespace = sanitizeNamespace(namespace);
  const exceedsTileLimit = grid.sizeX > 64 || grid.sizeZ > 64 || grid.sizeY > 256;
  const liveStructureCmd = exceedsTileLimit
    ? `/function ${currentSlug}_tiles`
    : `/structure load ${currentNamespace}:${currentSlug} ~ ~ ~`;
  const liveFunctionCmd = `/function ${currentSlug}`;
  const liveClearCmd = `/function ${currentSlug}_clear`;

  // Compile Hex Base .mcpack whenever user views Building -> Hex Base or toggles its modules
  useEffect(() => {
    if (mainSection !== 'building' || activeTab !== 'hexbase') return;
    let cancelled = false;
    setBuildingHexPack(true);
    setHexExportError(null);
    buildHexBasePack(hexConfig)
      .then((pack) => {
        if (!cancelled) setBuiltHexPack(pack);
      })
      .catch((err) => {
        if (!cancelled) {
          setHexExportError(
            err instanceof Error ? err.message : 'Could not build the Hex Base pack.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setBuildingHexPack(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mainSection, activeTab, hexConfig]);

  const handleDownloadHexPack = async () => {
    setBuildingHexPack(true);
    setHexExportError(null);
    try {
      const pack = builtHexPack ?? (await buildHexBasePack(hexConfig));
      setBuiltHexPack(pack);
      const url = URL.createObjectURL(pack.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = pack.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setHexExportError(
        err instanceof Error ? err.message : 'Could not download the Hex Base pack.'
      );
    } finally {
      setBuildingHexPack(false);
    }
  };

  const handleExportCitadel = async (citadel: BuiltCitadel) => {
    setExportingCitadel(true);
    setHexExportError(null);
    try {
      const pack = await buildMcPack(citadel.grid, {
        name: citadel.spec.name,
        description: `${citadel.spec.tagline} (${citadel.splicerId} palette)`,
        namespace: currentNamespace,
        compat: gameCompat,
      });
      const url = URL.createObjectURL(pack.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = pack.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setHexExportError(
        err instanceof Error ? err.message : 'Could not export the Citadel pack.'
      );
    } finally {
      setExportingCitadel(false);
    }
  };

  // Handle user image file import
  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a PNG, JPG, WebP, or GIF image file.');
      return;
    }
    try {
      const loaded = await loadImageFile(file);
      const cleanTitle = file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim()
        .slice(0, 40);

      setSource({
        id: `upload_${Date.now()}`,
        label: cleanTitle || 'Imported Image',
        buffer: loaded.buffer,
        previewUrl: loaded.dataUrl,
        originalWidth: loaded.originalWidth,
        originalHeight: loaded.originalHeight,
        isSample: false,
      });
      setPackName(cleanTitle || 'My Structure');
      // For detailed high-resolution images, start at a crisp build width and subtle edge sharpening
      if (loaded.originalWidth >= 900 || loaded.originalHeight >= 900) {
        setWidth((w) => Math.max(96, Math.min(192, w)));
        setAdjustments((prev) => ({
          ...prev,
          sharpen: prev.sharpen === 0 ? 35 : prev.sharpen,
        }));
      } else {
        setWidth((w) => Math.max(16, Math.min(64, w)));
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to load that image file.'
      );
    }
  };

  const handleSelectSample = (sampleId: string) => {
    const found = sampleItems.find((s) => s.tpl.id === sampleId);
    if (!found) return;
    setUploadError(null);
    setSource({
      id: found.tpl.id,
      label: found.tpl.name,
      buffer: found.buffer,
      previewUrl: found.previewUrl,
      originalWidth: found.buffer.width,
      originalHeight: found.buffer.height,
      isSample: true,
    });
    setPackName(found.tpl.name);
    if (!monoBlockId) {
      setMode(found.tpl.defaultMode);
      setDepth(found.tpl.defaultDepth);
    } else if (mode === 'statue') {
      setDepth(Math.min(28, Math.max(12, Math.round(found.tpl.defaultWidth * 0.3))));
    }
    setWidth(found.tpl.defaultWidth);
  };

  const handleSelectGalleryForStudio = async (item: ResolvedGalleryItem) => {
    setUploadError(null);
    const snapshot = {
      previousLabel: source.label,
      appliedLabel: item.title,
      source,
      packName,
      mode,
      width,
      depth,
      terrainStyle,
      terrainWaterLevel,
      terrainTrees,
      terrainStrata,
      terrainTrimSky,
      terrainSeed,
    };
    try {
      const loaded = await loadGalleryItemAsBuffer(item);
      setGalleryUndo(snapshot);
      setSource({
        id: `gallery_${item.id}`,
        label: item.title,
        buffer: loaded.buffer,
        previewUrl: loaded.dataUrl,
        originalWidth: loaded.originalWidth,
        originalHeight: loaded.originalHeight,
        isSample: item.sourceKind === 'sample',
      });
      setPackName(item.title);
      if (!monoBlockId) {
        setMode(item.recommendedBuildMode);
        setDepth(item.recommendedDepth);
      } else if (mode === 'statue') {
        setDepth(Math.min(28, Math.max(12, Math.round(item.recommendedWidth * 0.3))));
      }
      setWidth(item.recommendedWidth);
      if (item.recommendedBuildMode === 'terrain') {
        setTerrainStyle(item.recommendedTerrainStyle ?? 'spot');
        if (item.recommendedTerrainWaterLevel !== undefined) {
          setTerrainWaterLevel(item.recommendedTerrainWaterLevel);
        }
        if (item.recommendedTerrainTrees !== undefined) {
          setTerrainTrees(item.recommendedTerrainTrees);
        }
        if (item.recommendedTerrainStrata !== undefined) {
          setTerrainStrata(item.recommendedTerrainStrata);
        }
        if (item.recommendedTerrainTrimSky !== undefined) {
          setTerrainTrimSky(item.recommendedTerrainTrimSky);
        }
        if (item.recommendedTerrainSeed !== undefined) {
          setTerrainSeed(item.recommendedTerrainSeed);
        }
      }
      if (item.sourceKind === 'photo') {
        setAdjustments((prev) => ({
          ...prev,
          sharpen: prev.sharpen === 0 ? 30 : prev.sharpen,
        }));
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load that gallery image.';
      setUploadError(message);
      throw err;
    }
  };

  const handleUndoGalleryApply = () => {
    if (!galleryUndo) return;
    setSource(galleryUndo.source);
    setPackName(galleryUndo.packName);
    setMode(galleryUndo.mode);
    setWidth(galleryUndo.width);
    setDepth(galleryUndo.depth);
    setTerrainStyle(galleryUndo.terrainStyle);
    setTerrainWaterLevel(galleryUndo.terrainWaterLevel);
    setTerrainTrees(galleryUndo.terrainTrees);
    setTerrainStrata(galleryUndo.terrainStrata);
    setTerrainTrimSky(galleryUndo.terrainTrimSky);
    setTerrainSeed(galleryUndo.terrainSeed);
    setGalleryUndo(null);
  };

  const handlePresetChange = (presetId: PalettePresetId) => {
    setPalettePreset(presetId);
    const preset = PALETTE_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setEnabledCategories([...preset.categories]);
      if (presetId === 'survival') {
        setDisabledBlockIds(new Set(RARE_SURVIVAL_BLOCK_IDS));
      } else {
        setDisabledBlockIds(new Set());
      }
    }
  };

  const handleToggleBlock = (blockId: string) => {
    setDisabledBlockIds((prev) => {
      const next = new Set(prev);
      if (next.has(blockId)) next.delete(blockId);
      else next.add(blockId);
      return next;
    });
  };

  const handleSwapBlock = (fromId: string, toId: string) => {
    setBlockSwaps((prev) => {
      const next = { ...prev };
      if (!toId || toId === fromId) {
        delete next[fromId];
      } else {
        next[fromId] = toId;
      }
      return next;
    });
  };

  const handleSaveBuild = () => {
    const cleanName = packName.trim() || source.label || 'Untitled Build';
    const record: SavedBuildRecord = {
      id: `build_${Date.now()}`,
      name: cleanName,
      savedAt: Date.now(),
      sampleId: source.isSample ? source.id : null,
      mode,
      width,
      depth,
      facing,
      alphaThreshold,
      dither,
      hollow,
      invertDepth,
      smoothHeight,
      addPedestal,
      sculptStyle,
      sculptDetail,
      monoBlockId,
      monoPattern,
      monoThreshold,
      monoBacking,
      adjustments: { ...adjustments },
      palettePreset,
      enabledCategories: [...enabledCategories],
      disabledBlockIds: Array.from(disabledBlockIds),
      blockSwaps: { ...blockSwaps },
      namespace,
      packDesc,
      dimensionsLabel: `${grid.sizeX}×${grid.sizeY}×${grid.sizeZ}`,
      blockCount: grid.blockCount,
      uploadedPreviewUrl: !source.isSample && source.previewUrl.length < 180_000
        ? source.previewUrl
        : undefined,
    };

    const next = [record, ...savedBuilds].slice(0, 12);
    if (!writeSavedBuilds(next)) {
      // Retry without embedded thumbnail if browser storage is tight
      const lean = [{ ...record, uploadedPreviewUrl: undefined }, ...savedBuilds].slice(0, 12);
      if (!writeSavedBuilds(lean)) {
        setSavedNotice('Storage full — delete an older preset to save.');
        return;
      }
      setSavedBuilds(lean);
      setSavedNotice(`Saved "${cleanName}" settings (image excluded for space).`);
    } else {
      setSavedBuilds(next);
      setSavedNotice(
        source.isSample
          ? `Saved "${cleanName}" locally.`
          : `Saved "${cleanName}" settings (re-import custom photo to rebuild).`
      );
    }
    setSavedOpen(true);
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleLoadBuild = (record: SavedBuildRecord) => {
    if (record.sampleId) {
      const found = sampleItems.find((s) => s.tpl.id === record.sampleId);
      if (found) {
        setSource({
          id: found.tpl.id,
          label: found.tpl.name,
          buffer: found.buffer,
          previewUrl: found.previewUrl,
          originalWidth: found.buffer.width,
          originalHeight: found.buffer.height,
          isSample: true,
        });
      }
    }
    setMode(record.mode);
    setWidth(record.width);
    setDepth(record.depth);
    setFacing(record.facing);
    setAlphaThreshold(record.alphaThreshold);
    setDither(record.dither);
    setHollow(record.hollow);
    setInvertDepth(record.invertDepth);
    setSmoothHeight(record.smoothHeight);
    setAddPedestal(record.addPedestal);
    setSculptStyle(record.sculptStyle ?? 'cinematic');
    setSculptDetail(record.sculptDetail ?? 68);
    setMonoBlockId(record.monoBlockId ?? null);
    setMonoPattern(record.monoPattern ?? 'light_sculpt');
    setMonoThreshold(record.monoThreshold ?? 28);
    setMonoBacking(Boolean(record.monoBacking));
    setAdjustments(record.adjustments ?? DEFAULT_IMAGE_ADJUSTMENTS);
    setPalettePreset(record.palettePreset);
    setEnabledCategories([...record.enabledCategories]);
    setDisabledBlockIds(new Set(record.disabledBlockIds));
    setBlockSwaps({ ...(record.blockSwaps ?? {}) });
    setPackName(record.name);
    setNamespace(record.namespace);
    setPackDesc(record.packDesc);
    setSavedNotice(`Loaded "${record.name}".`);
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleDeleteBuild = (id: string) => {
    const next = savedBuilds.filter((b) => b.id !== id);
    setSavedBuilds(next);
    writeSavedBuilds(next);
  };

  const handleModeChange = (nextMode: BuildMode) => {
    setMode(nextMode);
    if (nextMode === 'statue' && depth < 12) {
      setDepth(Math.min(28, Math.max(12, Math.round(width * 0.45))));
    } else if (nextMode === 'terrain' && depth < 20) {
      setDepth(Math.min(48, Math.max(24, Math.round(width * 0.34))));
    } else if (nextMode === 'relief' && depth < 6) {
      setDepth(16);
    } else if ((nextMode === 'wall' || nextMode === 'floor') && depth > 6) {
      setDepth(2);
    }
  };

  const handleSelectMonoBlock = (blockId: string) => {
    const turningOn = !monoBlockId;
    setMonoBlockId(blockId);
    if (turningOn || (blockId === 'minecraft:end_rod' && mode !== 'statue' && mode !== 'relief')) {
      if (mode !== 'statue' && mode !== 'relief') {
        setMode('statue');
      }
      if (depth < 10) {
        setDepth(Math.min(28, Math.max(14, Math.round(width * 0.28))));
      }
    }
    if (blockId === 'minecraft:end_rod') {
      setRequestedLighting({ preset: 'night', seq: Date.now() });
    }
  };

  // 3D Builder (Multi-Photo + Modular Prefabs) handlers with Undo/Redo
  const commitMergerLayers = (
    updater: (prev: SceneLayer[]) => SceneLayer[],
    coalesceMs = 0
  ): SceneLayer[] => {
    const prev = mergerLayersRef.current;
    const next = updater(prev);
    if (next === prev) return prev;
    const now = Date.now();
    const shouldPush = coalesceMs === 0 || now - lastHistoryAtRef.current >= coalesceMs;
    mergerLayersRef.current = next;
    setMergerLayers(next);
    if (shouldPush) {
      lastHistoryAtRef.current = now;
      setHistoryPast((past) => [...past.slice(-24), prev]);
      setHistoryFuture([]);
    }
    return next;
  };

  const handleUndoMerger = () => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    const current = mergerLayersRef.current;
    setHistoryPast((past) => past.slice(0, -1));
    setHistoryFuture((future) => [current, ...future].slice(0, 25));
    mergerLayersRef.current = previous;
    setMergerLayers(previous);
    if (selectedMergerLayerId && !previous.some((l) => l.id === selectedMergerLayerId)) {
      setSelectedMergerLayerId(previous[0]?.id ?? null);
    }
  };

  const handleRedoMerger = () => {
    if (historyFuture.length === 0) return;
    const nextState = historyFuture[0];
    const current = mergerLayersRef.current;
    setHistoryFuture((future) => future.slice(1));
    setHistoryPast((past) => [...past.slice(-24), current]);
    mergerLayersRef.current = nextState;
    setMergerLayers(nextState);
    if (selectedMergerLayerId && !nextState.some((l) => l.id === selectedMergerLayerId)) {
      setSelectedMergerLayerId(nextState[0]?.id ?? null);
    }
  };

  const handleAddMergerFiles = async (fileList: FileList | File[]) => {
    setMergerUploadError(null);
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const validFiles = files.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      setMergerUploadError('Please select PNG, JPG, WebP, or GIF image files.');
      return;
    }

    try {
      const loadedList = await Promise.all(
        validFiles.map(async (file) => ({
          file,
          loaded: await loadImageFile(file),
        }))
      );

      let lastId = selectedMergerLayerId;
      commitMergerLayers((prev) => {
        const next: SceneLayer[] = [...prev];
        const baseLayer = prev.find(
          (l) => l.visible && l.kind === 'prefab' && l.prefabId === 'hex_base'
        );
        const deckY = baseLayer ? getBaseDeckY(baseLayer) : 0;

        loadedList.forEach(({ file, loaded }, idx) => {
          const cleanTitle = file.name
            .replace(/\.[^.]+$/, '')
            .replace(/[_-]+/g, ' ')
            .trim()
            .slice(0, 32);
          const slot = next.length;
          const id = `layer_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
          const offsetX = slot === 0 ? 0 : ((slot % 2 === 1 ? 1 : -1) * Math.ceil(slot / 2)) * 18;
          next.push({
            id,
            name: cleanTitle || `Photo ${slot + 1}`,
            sourceId: id,
            buffer: loaded.buffer,
            previewUrl: loaded.dataUrl,
            originalWidth: loaded.originalWidth,
            originalHeight: loaded.originalHeight,
            isSample: false,
            visible: true,
            accentColor: LAYER_ACCENT_COLORS[slot % LAYER_ACCENT_COLORS.length],
            mode: 'wall',
            width: loaded.originalWidth >= 800 || loaded.originalHeight >= 800 ? 40 : 28,
            depth: 3,
            facing: 'south',
            alphaThreshold: 128,
            dither: false,
            hollow: true,
            invertDepth: false,
            smoothHeight: true,
            addPedestal: true,
            sculptStyle: 'cinematic',
            sculptDetail: 65,
            removeBg: false,
            bgTolerance: 24,
            brightness: 0,
            contrast: 0,
            saturation: 0,
            sharpen: 0,
            x: Math.max(-160, Math.min(160, offsetX)),
            y: deckY,
            z: 0,
            rotationY: 0,
          });
          lastId = id;
        });

        return next;
      });
      if (lastId) {
        setSelectedMergerLayerId(lastId);
      }
    } catch (err) {
      setMergerUploadError(
        err instanceof Error ? err.message : 'Unable to load one or more selected images.'
      );
    }
  };

  const handleAddMergerSample = (sampleId: string) => {
    const found = sampleItems.find((s) => s.tpl.id === sampleId);
    if (!found) return;
    setMergerUploadError(null);
    const id = `layer_tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    commitMergerLayers((prev) => {
      const slot = prev.length;
      const baseLayer = prev.find(
        (l) => l.visible && l.kind === 'prefab' && l.prefabId === 'hex_base'
      );
      const deckY = baseLayer ? getBaseDeckY(baseLayer) : 0;
      const offsetX = slot === 0 ? 0 : ((slot % 2 === 1 ? 1 : -1) * Math.ceil(slot / 2)) * 12;
      const nextLayer: SceneLayer = {
        id,
        name: found.tpl.name,
        sourceId: found.tpl.id,
        buffer: found.buffer,
        previewUrl: found.previewUrl,
        originalWidth: found.buffer.width,
        originalHeight: found.buffer.height,
        isSample: true,
        visible: true,
        accentColor: LAYER_ACCENT_COLORS[slot % LAYER_ACCENT_COLORS.length],
        mode: found.tpl.defaultMode,
        width: Math.min(28, found.tpl.defaultWidth),
        depth: Math.max(2, Math.min(12, found.tpl.defaultDepth)),
        facing: 'south',
        alphaThreshold: 128,
        dither: false,
        hollow: true,
        invertDepth: false,
        smoothHeight: true,
        addPedestal: true,
        sculptStyle: 'cinematic',
        sculptDetail: 65,
        removeBg: false,
        bgTolerance: 24,
        brightness: 0,
        contrast: 0,
        saturation: 0,
        sharpen: 0,
        x: Math.max(-160, Math.min(160, offsetX)),
        y: deckY,
        z: 0,
        rotationY: 0,
      };
      return [...prev, nextLayer];
    });
    setSelectedMergerLayerId(id);
  };

  const handleAddMergerGalleryItem = async (item: ResolvedGalleryItem) => {
    setMergerUploadError(null);
    try {
      const loaded = await loadGalleryItemAsBuffer(item);
      const id = `layer_gal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      commitMergerLayers((prev) => {
        const slot = prev.length;
        const baseLayer = prev.find(
          (l) => l.visible && l.kind === 'prefab' && l.prefabId === 'hex_base'
        );
        const deckY = baseLayer ? getBaseDeckY(baseLayer) : 0;
        const offsetX = slot === 0 ? 0 : ((slot % 2 === 1 ? 1 : -1) * Math.ceil(slot / 2)) * 16;
        const nextLayer: SceneLayer = {
          id,
          name: item.title.slice(0, 32),
          sourceId: `gallery_${item.id}`,
          buffer: loaded.buffer,
          previewUrl: loaded.dataUrl,
          originalWidth: loaded.originalWidth,
          originalHeight: loaded.originalHeight,
          isSample: item.sourceKind === 'sample',
          visible: true,
          accentColor: LAYER_ACCENT_COLORS[slot % LAYER_ACCENT_COLORS.length],
          mode: item.recommendedBuildMode,
          width: Math.min(40, item.recommendedWidth),
          depth: Math.max(2, Math.min(12, item.recommendedDepth)),
          facing: 'south',
          alphaThreshold: 128,
          dither: false,
          hollow: true,
          invertDepth: false,
          smoothHeight: true,
          addPedestal: true,
          sculptStyle: 'cinematic',
          sculptDetail: 65,
          removeBg: false,
          bgTolerance: 24,
          brightness: 0,
          contrast: 0,
          saturation: 0,
          sharpen: 0,
          x: Math.max(-160, Math.min(160, offsetX)),
          y: deckY,
          z: 0,
          rotationY: 0,
        };
        return [...prev, nextLayer];
      });
      setSelectedMergerLayerId(id);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to add that gallery image.';
      setMergerUploadError(message);
      throw err;
    }
  };

  const handleAddMergerPrefab = (prefabId: PrefabId) => {
    setMergerUploadError(null);
    const def = PREFAB_BY_ID[prefabId];
    const seq = Date.now();
    let createdId = '';
    commitMergerLayers((prev) => {
      const baseLayer = prev.find(
        (l) => l.visible && l.kind === 'prefab' && l.prefabId === 'hex_base'
      );
      let x = 0;
      let y = 0;
      let z = 0;
      let scale = 1;

      if (prefabId === 'hex_base') {
        scale = 1.3;
        y = 0;
        x = 0;
        z = 0;
      } else {
        y = baseLayer ? getBaseDeckY(baseLayer) : 0;
        const nonBaseCount = prev.filter((l) => l.prefabId !== 'hex_base').length;
        const ringOffsets: [number, number][] = [
          [-12, -10],
          [12, -10],
          [-12, 8],
          [12, 8],
          [0, -13],
          [0, 12],
          [-16, 0],
          [16, 0],
        ];
        const slot = ringOffsets[nonBaseCount % ringOffsets.length];
        x = def.role === 'accent' && nonBaseCount === 0 ? 0 : slot[0];
        z = def.role === 'accent' && nonBaseCount === 0 ? 0 : slot[1];
      }

      const layer = createPrefabLayer(prefabId, { x, y, z, scale }, seq);
      createdId = layer.id;
      return prefabId === 'hex_base' ? [layer, ...prev] : [...prev, layer];
    });
    if (createdId) {
      setSelectedMergerLayerId(createdId);
    }
    if (prefabId === 'hex_base') {
      setFitSignal((s) => s + 1);
    }
  };

  const handleAutoCreate = (presetId: AutoCreatePresetId) => {
    setMergerUploadError(null);
    if (presetId === 'arrange_current') {
      commitMergerLayers((prev) =>
        autoArrangeExistingLayers(prev, compiledMergerLayers, isAdmin)
      );
      setFitSignal((s) => s + 1);
      return;
    }
    const generated = generateAutoPresetLayers(presetId);
    commitMergerLayers((prev) => {
      const preservedAdmin = isAdmin ? [] : prev.filter((l) => l.adminOnly);
      return [...preservedAdmin, ...generated];
    });
    const labelMap: Record<Exclude<AutoCreatePresetId, 'arrange_current'>, string> = {
      survival_hex: 'Playable Survival Hex Base',
      hex_fortress: 'Hex Fortress Base',
      castle_keep: 'Castle Keep',
      village_square: 'Village Square',
    };
    setMergerSceneName(labelMap[presetId]);
    const preferred =
      generated.find((l) => l.prefabId !== 'hex_base') ?? generated[0] ?? null;
    setSelectedMergerLayerId(preferred?.id ?? null);
    setFitSignal((s) => s + 1);
  };

  const handleUpdateMergerLayer = (id: string, patch: Partial<SceneLayer>) => {
    const isTransformDrag =
      Object.keys(patch).every((k) => k === 'x' || k === 'y' || k === 'z');
    commitMergerLayers(
      (prev) =>
        prev.map((l) => {
          if (l.id !== id) return l;
          if (!canEditLayer(l, isAdmin)) return l;
          const safePatch = isAdmin ? patch : { ...patch, adminOnly: l.adminOnly };
          return { ...l, ...safePatch };
        }),
      isTransformDrag ? 500 : 0
    );
  };

  const handleRemoveMergerLayer = (id: string) => {
    const next = commitMergerLayers((prev) => {
      const target = prev.find((l) => l.id === id);
      if (!target || !canEditLayer(target, isAdmin)) return prev;
      return prev.filter((l) => l.id !== id);
    });
    if (selectedMergerLayerId === id) {
      setSelectedMergerLayerId(next[0]?.id ?? null);
    }
  };

  const handleDuplicateMergerLayer = (id: string) => {
    const newId = `layer_dup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    commitMergerLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx < 0) return prev;
      const orig = prev[idx];
      const copy: SceneLayer = {
        ...orig,
        id: newId,
        locked: false,
        adminOnly: isAdmin ? orig.adminOnly : false,
        cloudLayerId: undefined,
        name: `${orig.name} Copy`.slice(0, 34),
        accentColor: LAYER_ACCENT_COLORS[prev.length % LAYER_ACCENT_COLORS.length],
        x: Math.min(160, orig.x + 12),
        z: Math.min(160, orig.z + 10),
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setSelectedMergerLayerId(newId);
  };

  const handleReorderMergerLayer = (id: string, dir: -1 | 1) => {
    commitMergerLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx < 0) return prev;
      const swapIdx = idx + dir;
      if (swapIdx < 0 || swapIdx >= prev.length) return prev;
      if (!canEditLayer(prev[idx], isAdmin) || !canEditLayer(prev[swapIdx], isAdmin)) {
        return prev;
      }
      const next = [...prev];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      return next;
    });
  };

  const handleApplyMergerPreset = (preset: SceneLayoutPreset) => {
    commitMergerLayers((prev) => {
      const arranged = applyLayoutPreset(prev, preset, compiledMergerLayers);
      return arranged.map((nextLayer, idx) =>
        canEditLayer(prev[idx], isAdmin) ? nextLayer : prev[idx]
      );
    });
    setFitSignal((s) => s + 1);
  };

  const handleLoadCloudAdminLayer = (docItem: AdminLayerDoc) => {
    const incomingLayer = adminLayerDocToSceneLayer(docItem);
    commitMergerLayers((prev) => {
      const existingIdx = prev.findIndex(
        (l) => l.cloudLayerId === docItem.id || l.id === incomingLayer.id
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = incomingLayer;
        return next;
      }
      return [...prev, incomingLayer];
    });
    setSelectedMergerLayerId(incomingLayer.id);
    setFitSignal((s) => s + 1);
  };

  const handleSyncLayerToCloud = async (layer: SceneLayer) => {
    if (!isAdmin || layer.kind !== 'prefab') return;
    const input = sceneLayerToAdminInput(layer);
    const existingDoc = layer.cloudLayerId
      ? cloudAdminLayers.find((c) => c.id === layer.cloudLayerId)
      : undefined;
    const saved = existingDoc
      ? await updateCloudAdminLayer(existingDoc.id, input, existingDoc)
      : await createCloudAdminLayer(input, layer.cloudLayerId);
    setCloudAdminLayers((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
    });
    commitMergerLayers((prev) =>
      prev.map((l) =>
        l.id === layer.id ? { ...l, adminOnly: true, cloudLayerId: saved.id } : l
      )
    );
  };

  const handleApplyAiActions = (actions: AiBuilderAction[]): string[] => {
    if (actions.length === 0) return [];
    const result = applyAiActionsToLayers(
      mergerLayers,
      selectedMergerLayerId,
      actions,
      compiledMergerLayers,
      isAdmin
    );

    if (result.requestedHistory === 'undo') {
      handleUndoMerger();
      return result.appliedLabels;
    }
    if (result.requestedHistory === 'redo') {
      handleRedoMerger();
      return result.appliedLabels;
    }

    const layersChanged =
      result.nextLayers.length !== mergerLayers.length ||
      result.nextLayers.some((l, idx) => l !== mergerLayers[idx]);

    if (layersChanged) {
      setHistoryPast((past) => [...past.slice(-24), mergerLayers]);
      setHistoryFuture([]);
      lastHistoryAtRef.current = Date.now();
      setMergerLayers(result.nextLayers);
    }

    if (result.nextSelectedId !== selectedMergerLayerId) {
      setSelectedMergerLayerId(result.nextSelectedId);
    }
    if (result.nextSceneName) {
      setMergerSceneName(result.nextSceneName);
    }
    if (result.shouldFitCamera) {
      setFitSignal((s) => s + 1);
    }
    return result.appliedLabels;
  };

  const activeExportGrid = exportSource === 'merger' ? mergedScene.grid : grid;
  const activeExportName = exportSource === 'merger' ? mergerSceneName : packName;
  const activeExportBuffer =
    exportSource === 'merger'
      ? (mergerLayers.find((l) => l.visible)?.buffer ?? adjustedBuffer)
      : adjustedBuffer;
  const activeExportDesc =
    exportSource === 'merger'
      ? `Merged ${mergerLayers.filter((l) => l.visible).length}-photo 3D structure created with Hexavora.`
      : packDesc;

  // Build real .mcpack archive whenever the Export modal opens
  useEffect(() => {
    if (!exportOpen) return;
    let cancelled = false;
    setBuildingPack(true);
    setBuildError(null);

    (async () => {
      try {
        const iconBytes = await bufferToPackIconBytes(activeExportBuffer);
        const pack = await buildMcPack(activeExportGrid, {
          name: activeExportName,
          description: activeExportDesc,
          namespace,
          iconPngBytes: iconBytes,
          compat: gameCompat,
        });
        if (!cancelled) {
          setBuiltPack(pack);
        }
      } catch (err) {
        if (!cancelled) {
          setBuildError(
            err instanceof Error ? err.message : 'Failed to package .mcpack archive.'
          );
        }
      } finally {
        if (!cancelled) setBuildingPack(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [exportOpen, activeExportGrid, activeExportName, activeExportDesc, namespace, activeExportBuffer, gameCompat]);

  const is3DMode = mode === 'relief' || mode === 'terrain' || mode === 'statue';
  const isAiryMono =
    monoBlockId === 'minecraft:end_rod' ||
    monoBlockId === 'minecraft:glass' ||
    monoBlockId === 'minecraft:iron_bars';
  const depthLabel =
    mode === 'relief'
      ? 'Relief depth'
      : mode === 'terrain'
      ? 'Max height'
      : mode === 'statue'
      ? 'Sculpt thickness'
      : 'Thickness';
  const depthMin = mode === 'statue' ? 4 : is3DMode ? 2 : 1;
  const depthMax = is3DMode ? MAX_DEPTH_BLOCKS : 6;

  const handlePrimaryExport = () => {
    if (mainSection === 'building' && activeTab === 'hexbase') {
      void handleDownloadHexPack();
    } else if (mainSection === 'building' && activeTab === 'merger') {
      setExportSource('merger');
      setExportOpen(true);
    } else {
      setExportSource('studio');
      setExportOpen(true);
    }
  };

  const mainNavItems: {
    id: 'building' | 'painting' | 'addons' | 'worlds' | 'development';
    label: string;
    shortLabel: string;
    Icon: typeof Box;
  }[] = [
    { id: 'building', label: 'Building', shortLabel: 'Building', Icon: Box },
    { id: 'painting', label: 'Painting', shortLabel: 'Painting', Icon: Paintbrush },
    { id: 'addons', label: 'Addons & Mods', shortLabel: 'Mods', Icon: Zap },
    { id: 'worlds', label: 'Custom Worlds', shortLabel: 'Worlds', Icon: Compass },
    { id: 'development', label: 'Under Development', shortLabel: 'Dev', Icon: FlaskConical },
  ];

  const allBuildingTools: { id: AppTab; label: string; Icon: typeof Box }[] = [
    { id: 'studio', label: '3D Structure', Icon: ImageIcon },
    { id: 'merger', label: 'Builder', Icon: Box },
    { id: 'hexbase', label: 'Hex Base', Icon: Hexagon },
    { id: 'palette', label: 'Palette', Icon: Palette },
    { id: 'guide', label: 'Guide', Icon: BookOpen },
  ];

  const visibleBuildingTools = allBuildingTools.filter((item) =>
    activeConfig.visibleTabs.includes(item.id)
  );
  const safeBuildingTools =
    visibleBuildingTools.length > 0 ? visibleBuildingTools : [allBuildingTools[0]];

  useEffect(() => {
    if (!safeBuildingTools.some((item) => item.id === activeTab)) {
      setActiveTab(safeBuildingTools[0].id);
    }
  }, [activeTab, safeBuildingTools]);

  if (edition === 'choose') {
    return (
      <>
        <EditionPicker
          onSelectEdition={(next) => {
            setEdition(next);
            if (next === 'bedrock') setMainSection('home');
          }}
          accessLabel={accessSession?.label ?? null}
          showGetApp={activeConfig.showGetAppButton}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (edition === 'java') {
    return (
      <>
        <JavaWorkspace onSwitchEdition={() => setEdition('choose')} />
        <OfflineIndicator />
      </>
    );
  }

  if (mainSection === 'home') {
    return (
      <>
        <HomeHub
          onSelectSection={(section) => setMainSection(section)}
          onSwitchEdition={() => setEdition('choose')}
          accessLabel={accessSession?.label ?? null}
          showGetApp={activeConfig.showGetAppButton}
        />
        <OfflineIndicator />
        <AdminDesignDrawer />
      </>
    );
  }

  return (
    <div
      className={`bs-app-shell ${
        mainSection === 'building' && activeTab === 'merger'
          ? 'h-[100dvh] overflow-hidden'
          : 'min-h-screen lg:h-screen'
      } flex flex-col bg-[#0B0F13] text-[#F1F5F8]`}
    >
      {/* Strict 3-zone Top Bar Contract */}
      <header
        className={`bs-header ${
          activeConfig.compactHeader ? 'h-11' : 'h-14'
        } shrink-0 px-3 sm:px-6 bg-[#12181E] border-b border-[#232E38] flex items-center justify-between gap-2 sm:gap-6`}
      >
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            setMainSection('home');
          }}
          title="Back to Hexavora Home"
          className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-bold tracking-tight text-[#F1F5F8] whitespace-nowrap shrink-0"
        >
          <HexavoraLogo className={activeConfig.compactHeader ? 'w-6 h-6' : 'w-7 h-7'} />
          <span>Hexavora</span>
          {activeConfig.brandSubtitle.trim() && (
            <span className="hidden sm:inline text-[11px] font-sans font-medium text-[var(--accent)] px-1.5 py-0.5 rounded border border-[var(--accent)]/40">
              {activeConfig.brandSubtitle}
            </span>
          )}
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 overflow-x-auto no-scrollbar"
        >
          {mainNavItems.map(({ id, label, Icon }) => {
            const active = mainSection === id;
            const accentClass =
              id === 'development'
                ? 'bg-[#A855F7]'
                : id === 'addons'
                  ? 'bg-[#00F0FF]'
                  : id === 'worlds'
                    ? 'bg-[#22C55E]'
                    : 'bg-[#E59A38]';
            const iconClass =
              id === 'development'
                ? 'text-[#C084FC]'
                : id === 'addons'
                  ? 'text-[#00F0FF]'
                  : id === 'worlds'
                    ? 'text-[#22C55E]'
                    : 'text-[#E59A38]';
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMainSection(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative inline-flex items-center gap-1.5 ${
                  activeConfig.compactHeader ? 'py-2.5' : 'py-4'
                } text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#F1F5F8]'
                    : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? iconClass : 'opacity-70'}`} aria-hidden="true" />
                <span>{label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 right-0 h-[2px] ${accentClass}`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setEdition('choose')}
            title="Switch between Bedrock and Java Edition"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#0E1318] border border-[#2A3744] text-[#DCE6EF] hover:border-[#22C55E]/70 hover:text-[#4ADE80] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Switch Edition</span>
          </button>
          <DeviceTierSwitcher />
          {canEditUi && (
            <button
              type="button"
              onClick={openDesigner}
              aria-label="Open Developer UI/UX Designer"
              title="Edit app UI & UX"
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-lg border text-[var(--accent)] bg-[var(--accent-soft)] border-[var(--accent)]/60 hover:bg-[var(--accent)]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
              <span>Edit UI</span>
              {hasDraftChanges && (
                <span
                  aria-label="Unsaved draft changes"
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                />
              )}
            </button>
          )}
          {activeConfig.showGetAppButton && <PWAInstallButton />}
          {mainSection === 'building' && (
            <button
              type="button"
              onClick={handlePrimaryExport}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-[#141008] bg-[#E59A38] rounded-lg hover:bg-[#F2AD4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                {activeTab === 'hexbase'
                  ? 'Export HexBase'
                  : activeTab === 'merger'
                  ? 'Export Merged'
                  : 'Export .mcpack'}
              </span>
              <span className="sm:hidden">Export</span>
            </button>
          )}
        </div>
      </header>

      <AnnouncementBanner />
      <UiDesignLayerSlot slot="top_banner" onNavigateTab={navigateFromDesignTab} />

      {/* Dedicated mobile navigation bar */}
      {resolvedTier !== 'command' && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden shrink-0 grid grid-cols-5 bg-[#12181E] border-b border-[#232E38]"
        >
          {mainNavItems.map(({ id, label, shortLabel, Icon }) => {
            const active = mainSection === id;
            const iconClass =
              id === 'development'
                ? 'text-[#C084FC]'
                : id === 'addons'
                  ? 'text-[#00F0FF]'
                  : id === 'worlds'
                    ? 'text-[#22C55E]'
                    : 'text-[#E59A38]';
            const barClass =
              id === 'development'
                ? 'bg-[#A855F7]'
                : id === 'addons'
                  ? 'bg-[#00F0FF]'
                  : id === 'worlds'
                    ? 'bg-[#22C55E]'
                    : 'bg-[#E59A38]';
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMainSection(id)}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-[#F1F5F8]' : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? iconClass : ''}`}
                  aria-hidden="true"
                />
                <span className="leading-none whitespace-nowrap">{shortLabel}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-3 right-3 h-[2px] ${barClass}`}
                  />
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Main Content Area (wrapped to support Workshop left rail) */}
      <div className="flex-1 flex min-h-0 min-w-0">
        {resolvedTier === 'workshop' && (
          <nav
            aria-label="Hexavora quick rail"
            className="bs-workshop-rail hidden lg:flex w-[64px] shrink-0 flex-col items-center justify-between py-3 px-1.5 gap-2"
          >
            <div className="flex flex-col items-center gap-2 w-full">
              {mainNavItems.map(({ id, label, shortLabel, Icon }) => {
                const active = mainSection === id;
                const activeCls =
                  id === 'development'
                    ? 'bg-[#A855F7]/15 text-[#C084FC]'
                    : id === 'addons'
                      ? 'bg-[#00F0FF]/15 text-[#00F0FF]'
                      : id === 'worlds'
                        ? 'bg-[#22C55E]/15 text-[#4ADE80]'
                        : 'bg-[var(--accent-soft)] text-[var(--accent)]';
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMainSection(id)}
                    title={label}
                    aria-label={label}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex flex-col items-center gap-1 py-2.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? activeCls
                        : 'text-[#8C9FB0] hover:text-[#F1F5F8] hover:bg-[#172029]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="leading-none whitespace-nowrap">{shortLabel}</span>
                  </button>
                );
              })}
            </div>
            {mainSection === 'building' && (
              <button
                type="button"
                onClick={handlePrimaryExport}
                title="Export .mcpack"
                aria-label="Quick export .mcpack"
                className="w-full flex flex-col items-center gap-0.5 py-2 rounded-lg text-[10px] font-semibold bg-[#E59A38] text-[#141008] hover:bg-[#F2AD4E] transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="leading-none">Pack</span>
              </button>
            )}
          </nav>
        )}

      <div className="flex-1 flex flex-col min-h-0 min-w-0">
      <UiDesignLayerSlot slot="studio_notice" onNavigateTab={navigateFromDesignTab} />

      {/* Section 1: Building (sub-tools bar) */}
      {mainSection === 'building' && (
        <div className="shrink-0 px-3 sm:px-4 py-2 bg-[#0E1318] border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Building tools"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#12181E] border border-[#232E38] max-w-full overflow-x-auto no-scrollbar"
          >
            {safeBuildingTools.map(({ id, label }) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(id)}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#E59A38] text-[#141008]'
                      : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#8C9FB0] hidden md:inline">
            {activeTab === 'studio'
              ? 'Convert any image into a 3D Minecraft Bedrock structure (.mcpack)'
              : activeTab === 'merger'
              ? 'Combine multiple photos, prefabs & bases into one 3D scene'
              : activeTab === 'hexbase'
              ? 'Mega hex citadel concepts & 3-tier survival base commands'
              : activeTab === 'palette'
              ? 'Customize and swap blocks used in your structure'
              : 'Import steps and ready-to-paste Minecraft commands'}
          </span>
        </div>
      )}

      {/* Section 2: Painting */}
      {mainSection === 'painting' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="shrink-0 px-3 sm:px-4 py-2 bg-[#0E1318] border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F1F5F8]">
              <Paintbrush className="w-3.5 h-3.5 text-[#E59A38]" aria-hidden="true" />
              <span>Painting Studio</span>
            </div>
            <span className="text-[11px] text-[#8C9FB0] hidden sm:inline">
              Create standalone wall paintings (.mcaddon, keeps all 26 classic) or replace kz.png slots
            </span>
          </div>
          <PaintingsPanel
            studioImageUrl={adjustedPreviewUrl}
            studioImageLabel={source.label}
            gameCompat={gameCompat}
            onGameCompatChange={setGameCompat}
          />
        </div>
      )}

      {/* Section 3: Addons & Mods */}
      {mainSection === 'addons' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="shrink-0 px-3 sm:px-4 py-2 bg-[#0E1318] border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Addons and mods"
              className="inline-flex items-center p-0.5 rounded-lg bg-[#12181E] border border-[#232E38] max-w-full overflow-x-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={addonTool === 'neon_guns'}
                onClick={() => setAddonTool('neon_guns')}
                className={`px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  addonTool === 'neon_guns'
                    ? 'bg-[#00F0FF] text-[#05161A]'
                    : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Neon Guns</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={addonTool === 'allharvest'}
                onClick={() => setAddonTool('allharvest')}
                className={`px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  addonTool === 'allharvest'
                    ? 'bg-[#22C55E] text-[#052010]'
                    : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Pickaxe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>AllHarvest QoL</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={addonTool === 'custom_music'}
                onClick={() => setAddonTool('custom_music')}
                className={`px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  addonTool === 'custom_music'
                    ? 'bg-[#F59E0B] text-[#1A1002]'
                    : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Disc3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Custom Discs</span>
              </button>
            </div>
            <span className="text-[11px] text-[#8C9FB0] hidden sm:inline">
              {addonTool === 'neon_guns'
                ? 'Sci-fi + neon 5-gun .mcaddon with 3D attachables, laser tracers & zero player.json conflicts'
                : addonTool === 'allharvest'
                  ? 'Trending 2026 QoL pack: Vein Miner, Tree Chopper, Auto-Replant, Magnet Drops & Soul Gravestones'
                  : 'Upload MP3/WAV tracks to add custom discs for both vanilla Jukeboxes & Custom Noteblocks'}
            </span>
          </div>
          {addonTool === 'neon_guns' ? (
            <NeonArsenalPanel
              gameCompat={gameCompat}
              onGameCompatChange={setGameCompat}
            />
          ) : addonTool === 'allharvest' ? (
            <AllHarvestPanel
              gameCompat={gameCompat}
              onGameCompatChange={setGameCompat}
            />
          ) : (
            <CustomMusicPanel
              gameCompat={gameCompat}
              onGameCompatChange={setGameCompat}
            />
          )}
        </div>
      )}

      {/* Section 4: Custom Survival Worlds */}
      {mainSection === 'worlds' && (
        <CustomWorldsPanel
          gameCompat={gameCompat}
          onGameCompatChange={setGameCompat}
          focusMythicDungeon={focusMythicDungeon}
          onOpenChakras={() => {
            setMainSection('development');
          }}
        />
      )}

      {/* Section 5: Under Development (Protected by server-verified access keys) */}
      {mainSection === 'development' && (
        <div className="flex-1 flex flex-col min-h-0">
          {!hasDevSectionAccess ? (
            <AccessGate />
          ) : (
            <>
              <div className="shrink-0 px-3 sm:px-5 py-2.5 bg-[#0E1318] border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                      isDeveloper
                        ? 'bg-[#E59A38]/15 border-[#E59A38]/40 text-[#FDE68A]'
                        : 'bg-[#A855F7]/15 border-[#A855F7]/40 text-[#E9D5FF]'
                    }`}
                  >
                    <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{isDeveloper ? 'Developer Admin Access' : 'Tester Access'}</span>
                  </span>
                  <span className="text-[11px] text-[#94A3B8] truncate hidden sm:inline">
                    7 Chakras Mythic Add-on · Private Development Preview
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isDeveloper && (
                    <button
                      type="button"
                      onClick={openDesigner}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#E59A38] text-[#141008] hover:bg-[#F2AD4E] transition-colors cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Admin UI/UX</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void lock()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border border-[#2B3744] bg-[#141B22] text-[#CBD5E1] hover:bg-[#1E2832] transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
                    <span>Lock</span>
                  </button>
                </div>
              </div>
              <ChakraSystemPanel
                gameCompat={gameCompat}
                onGameCompatChange={setGameCompat}
                onInspectDungeon={(dungeonId) => {
                  setFocusMythicDungeon((prev) => ({ id: dungeonId, seq: (prev?.seq ?? 0) + 1 }));
                  setMainSection('worlds');
                }}
              />
            </>
          )}
        </div>
      )}

      {mainSection === 'building' && activeTab === 'studio' && (
        <div className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0">
          {/* Left Inspector Rail */}
          <aside
            aria-label="Structure settings"
            className="w-full lg:w-[328px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] lg:overflow-y-auto pb-20 lg:pb-0"
          >
            <div className="divide-y divide-[#1F2933]">
              {/* 1. Source Image */}
              <section className="p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                    Source image
                  </h2>
                  <span className="text-[11px] font-mono text-[#7E92A4] tabular-nums">
                    {source.originalWidth}×{source.originalHeight} px
                  </span>
                </div>

                {/* Drop zone / preview */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    handleFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`flex items-center gap-3 p-2.5 rounded-lg border border-dashed transition-colors ${
                    dragOver
                      ? 'border-[#E59A38] bg-[#E59A38]/12'
                      : 'border-[#334250] bg-[#0E1318]'
                  }`}
                >
                  <div className="w-14 h-14 rounded-md bg-[#182028] border border-[#26323D] overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src={adjustedPreviewUrl}
                      alt={source.label}
                      className="w-full h-full object-contain"
                      style={{ imageRendering: source.originalWidth <= 64 ? 'pixelated' : 'auto' }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#F1F5F8] truncate">
                      {source.label}
                    </p>
                    <p className="text-xs text-[#8C9FB0] mt-0.5">
                      PNG, JPG, WebP, or GIF
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E59A38] hover:text-[#F2AD4E] cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        Import image
                      </button>
                      <button
                        type="button"
                        onClick={() => setGalleryModalMode('studio')}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DCE6EF] hover:text-[#F2AD4E] cursor-pointer"
                      >
                        <LayoutGrid className="w-3.5 h-3.5 text-[#E59A38]" aria-hidden="true" />
                        Gallery
                      </button>
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    aria-label="Import image file"
                    className="sr-only"
                    onChange={(e) => {
                      handleFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>

                {uploadError && (
                  <p role="alert" className="text-xs text-[#F07178]">
                    {uploadError}
                  </p>
                )}

                {galleryUndo && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#121C26] border border-[#2C3E4F] text-xs">
                    <span className="text-[#C6D4E0] truncate">
                      Loaded <strong className="text-[#F1F5F8]">{galleryUndo.appliedLabel}</strong>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleUndoGalleryApply}
                        className="inline-flex items-center gap-1 font-semibold text-[#F2AD4E] hover:text-[#FFD089] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        Undo
                      </button>
                      <button
                        type="button"
                        onClick={() => setGalleryUndo(null)}
                        aria-label="Dismiss undo notice"
                        className="text-[#7E92A4] hover:text-[#DCE6EF] cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                )}

                {/* Inbuilt Gallery Quick Strip (Nature, Technoblade & Minecraft) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-[#8C9FB0]">Inbuilt gallery</span>
                    <button
                      type="button"
                      onClick={() => setGalleryModalMode('studio')}
                      className="text-[11px] font-medium text-[#E59A38] hover:text-[#F2AD4E] cursor-pointer"
                    >
                      Browse all {getResolvedGalleryItems().length}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {galleryPhotoItems.slice(0, 9).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void handleSelectGalleryForStudio(item)}
                        title={item.title}
                        className={`group flex flex-col items-center gap-1 p-1 rounded-md border text-center transition-colors cursor-pointer ${
                          source.id === `gallery_${item.id}`
                            ? 'border-[#E59A38] bg-[#E59A38]/12'
                            : 'border-[#232E38] bg-[#0E1318] hover:border-[#3A4A5A]'
                        }`}
                      >
                        <div className="w-full aspect-[4/3] rounded-sm overflow-hidden bg-[#182028]">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-150 group-hover:scale-105"
                          />
                        </div>
                        <span className="text-[10.5px] font-medium text-[#DCE6EF] leading-tight whitespace-nowrap truncate max-w-full">
                          {item.shortTitle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Built-in starter templates */}
                <div>
                  <div className="text-[11px] text-[#8C9FB0] mb-1.5">
                    Starter pixel shapes
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {sampleItems.map(({ tpl, previewUrl }) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectSample(tpl.id)}
                        className={`flex flex-col items-center gap-1 p-1.5 rounded-md border text-center transition-colors cursor-pointer ${
                          source.id === tpl.id
                            ? 'border-[#E59A38]/60 bg-[#E59A38]/12'
                            : 'border-[#232E38] bg-[#0E1318] hover:bg-[#172029]'
                        }`}
                      >
                        <img
                          src={previewUrl}
                          alt=""
                          className="w-9 h-9 object-contain"
                          style={{ imageRendering: 'pixelated' }}
                        />
                        <span className="text-[11px] font-medium text-[#DCE6EF] leading-tight whitespace-nowrap truncate max-w-full">
                          {tpl.name.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* 1b. Image Tuning & Background Cutout */}
              <section className="p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => setAdjustOpen((v) => !v)}
                  aria-expanded={adjustOpen}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="font-display text-sm font-semibold text-[#F1F5F8]">
                    Image tuning
                    {adjustmentsActive && (
                      <span className="ml-1.5 text-[11px] font-mono font-normal text-[#E59A38]">
                        Active
                      </span>
                    )}
                  </span>
                  {adjustOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#8C9FB0]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#8C9FB0]" aria-hidden="true" />
                  )}
                </button>

                {adjustOpen && (
                  <div className="mt-3.5 space-y-3.5">
                    <label className="flex items-center gap-2.5 text-xs text-[#C6D4E0] cursor-pointer">
                      <input
                        id="remove-bg-checkbox"
                        type="checkbox"
                        checked={adjustments.removeBg}
                        onChange={(e) =>
                          setAdjustments((prev) => ({ ...prev, removeBg: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#E59A38] rounded"
                      />
                      <span>Remove outer background</span>
                    </label>

                    {adjustments.removeBg && (
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <label htmlFor="bg-tolerance-slider" className="text-[#97A8B8]">
                            Background tolerance
                          </label>
                          <span className="font-mono text-[#F1F5F8] tabular-nums">
                            {adjustments.bgTolerance}
                          </span>
                        </div>
                        <input
                          id="bg-tolerance-slider"
                          type="range"
                          min={5}
                          max={100}
                          step={1}
                          value={adjustments.bgTolerance}
                          onChange={(e) =>
                            setAdjustments((prev) => ({
                              ...prev,
                              bgTolerance: Number(e.target.value),
                            }))
                          }
                          className="studio-slider w-full"
                        />
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="brightness-slider" className="text-[#97A8B8]">
                          Brightness
                        </label>
                        <span className="font-mono text-[#F1F5F8] tabular-nums">
                          {adjustments.brightness > 0
                            ? `+${adjustments.brightness}`
                            : adjustments.brightness}
                        </span>
                      </div>
                      <input
                        id="brightness-slider"
                        type="range"
                        min={-100}
                        max={100}
                        step={2}
                        value={adjustments.brightness}
                        onChange={(e) =>
                          setAdjustments((prev) => ({
                            ...prev,
                            brightness: Number(e.target.value),
                          }))
                        }
                        className="studio-slider w-full"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="contrast-slider" className="text-[#97A8B8]">
                          Contrast
                        </label>
                        <span className="font-mono text-[#F1F5F8] tabular-nums">
                          {adjustments.contrast > 0
                            ? `+${adjustments.contrast}`
                            : adjustments.contrast}
                        </span>
                      </div>
                      <input
                        id="contrast-slider"
                        type="range"
                        min={-100}
                        max={100}
                        step={2}
                        value={adjustments.contrast}
                        onChange={(e) =>
                          setAdjustments((prev) => ({
                            ...prev,
                            contrast: Number(e.target.value),
                          }))
                        }
                        className="studio-slider w-full"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="saturation-slider" className="text-[#97A8B8]">
                          Saturation
                        </label>
                        <span className="font-mono text-[#F1F5F8] tabular-nums">
                          {adjustments.saturation > 0
                            ? `+${adjustments.saturation}`
                            : adjustments.saturation}
                        </span>
                      </div>
                      <input
                        id="saturation-slider"
                        type="range"
                        min={-100}
                        max={100}
                        step={2}
                        value={adjustments.saturation}
                        onChange={(e) =>
                          setAdjustments((prev) => ({
                            ...prev,
                            saturation: Number(e.target.value),
                          }))
                        }
                        className="studio-slider w-full"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="sharpen-slider" className="text-[#97A8B8]">
                          Detail sharpness
                        </label>
                        <span className="font-mono text-[#F1F5F8] tabular-nums">
                          {adjustments.sharpen}%
                        </span>
                      </div>
                      <input
                        id="sharpen-slider"
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={adjustments.sharpen}
                        onChange={(e) =>
                          setAdjustments((prev) => ({
                            ...prev,
                            sharpen: Number(e.target.value),
                          }))
                        }
                        className="studio-slider w-full"
                      />
                    </div>

                    {adjustmentsActive && (
                      <button
                        type="button"
                        onClick={() => setAdjustments(DEFAULT_IMAGE_ADJUSTMENTS)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#97A8B8] hover:text-[#F1F5F8] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Reset tuning
                      </button>
                    )}
                  </div>
                )}
              </section>

              {/* 2. Build Mode */}
              <section className="p-4 sm:p-5 space-y-3">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                  Structure mode
                </h2>
                <div
                  role="group"
                  aria-label="Structure mode"
                  className="grid grid-cols-5 gap-0.5 p-1 bg-[#0E1318] border border-[#232E38] rounded-lg"
                >
                  {BUILD_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleModeChange(m.id)}
                      aria-pressed={mode === m.id}
                      className={`py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        mode === m.id
                          ? 'bg-[#E59A38] text-[#141008] font-semibold'
                          : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                {mode === 'statue' && (
                  <div className="space-y-3 pt-1">
                    <div>
                      <div className="text-[11px] text-[#97A8B8] mb-1.5">
                        Sculpt style
                      </div>
                      <div
                        role="group"
                        aria-label="Statue sculpt style"
                        className="grid grid-cols-3 gap-0.5 p-0.5 bg-[#0E1318] border border-[#232E38] rounded-md"
                      >
                        {(
                          [
                            ['cinematic', 'Cinematic'],
                            ['high_relief', 'High-Relief'],
                            ['rounded', 'Rounded'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setSculptStyle(id)}
                            aria-pressed={sculptStyle === id}
                            className={`py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              sculptStyle === id
                                ? 'bg-[#1F2B36] text-[#F1F5F8]'
                                : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-[#8C9FB0] leading-relaxed">
                      {sculptStyle === 'cinematic'
                        ? 'Auto-detects full scenes for multi-plane 3D diorama depth, or sculpts cutouts symmetrically.'
                        : sculptStyle === 'high_relief'
                        ? 'Deep layered bas-relief carved from brightness, focal color, edges, and foreground perspective.'
                        : 'Classic double-sided rounded silhouette for logos, icons, and isolated characters.'}
                    </p>
                  </div>
                )}
                {(mode === 'statue' || mode === 'relief') && (
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <label htmlFor="detail-slider" className="text-[#97A8B8]">
                        Edge &amp; armor carving
                      </label>
                      <span className="font-mono text-[#F1F5F8] tabular-nums">
                        {sculptDetail}%
                      </span>
                    </div>
                    <input
                      id="detail-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={sculptDetail}
                      onChange={(e) => setSculptDetail(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </div>
                )}
                {mode === 'terrain' && (
                  <div className="space-y-3 pt-1">
                    <div>
                      <div className="text-[11px] text-[#97A8B8] mb-1.5">
                        Terrain style
                      </div>
                      <div
                        role="group"
                        aria-label="Terrain generation style"
                        className="grid grid-cols-4 gap-0.5 p-0.5 bg-[#0E1318] border border-[#232E38] rounded-md"
                      >
                        {TERRAIN_STYLE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTerrainStyle(opt.id)}
                            aria-pressed={terrainStyle === opt.id}
                            title={opt.hint}
                            className={`py-1 px-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              terrainStyle === opt.id
                                ? 'bg-[#E59A38] text-[#141008] font-semibold'
                                : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {grid.terrainSummary && (
                      <div className="space-y-1">
                        <p className="text-[11px] text-[#C8D6E2] leading-relaxed">
                          <span className="capitalize font-medium text-[#F1F5F8]">
                            {grid.terrainSummary.dominantBiome}
                          </span>{' '}
                          · {grid.terrainSummary.directionHint}
                          {grid.terrainSummary.waterfallCount > 0 &&
                            ` · ${grid.terrainSummary.waterfallCount} waterfall${
                              grid.terrainSummary.waterfallCount === 1 ? '' : 's'
                            }`}
                          {grid.terrainSummary.treeCount > 0 &&
                            ` · ${grid.terrainSummary.treeCount} tree${
                              grid.terrainSummary.treeCount === 1 ? '' : 's'
                            }`}
                          {grid.terrainSummary.skyCoveragePct > 0 &&
                            ` · ${grid.terrainSummary.skyCoveragePct}% sky trimmed`}
                        </p>
                        {terrainValidation && terrainValidation.errors.length > 0 && (
                          <p role="alert" className="text-[11px] text-[#F07178]">
                            {terrainValidation.errors.join(' ')}
                          </p>
                        )}
                        {terrainValidation &&
                          terrainValidation.errors.length === 0 &&
                          terrainValidation.warnings.length > 0 && (
                            <p className="text-[11px] text-[#F2AD4E]">
                              {terrainValidation.warnings.join(' ')}
                            </p>
                          )}
                        {terrainValidation &&
                          terrainValidation.errors.length === 0 &&
                          terrainValidation.warnings.length === 0 && (
                            <p className="text-[10.5px] text-[#7E92A4] tabular-nums">
                              Validated 3D terrain · {terrainValidation.baseCoveragePct}% grounded base
                            </p>
                          )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="terrain-seed-input" className="text-xs text-[#97A8B8] shrink-0">
                        Seed
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          id="terrain-seed-input"
                          type="number"
                          min={0}
                          max={999999}
                          value={terrainSeed}
                          onChange={(e) => {
                            const next = Number.parseInt(e.target.value, 10);
                            setTerrainSeed(Number.isFinite(next) ? Math.max(0, Math.min(999999, next)) : 0);
                          }}
                          className="w-24 px-2 py-1 text-xs font-mono tabular-nums bg-[#0E1318] border border-[#232E38] rounded-md text-[#F1F5F8] focus:outline-none focus:border-[#E59A38]"
                        />
                        <button
                          type="button"
                          onClick={() => setTerrainSeed(Math.floor(Math.random() * 9999) + 1)}
                          className="px-2 py-1 text-[11px] font-medium text-[#DCE6EF] bg-[#161E26] border border-[#2A3744] rounded-md hover:border-[#E59A38]/60 cursor-pointer whitespace-nowrap"
                        >
                          Random
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <label htmlFor="terrain-smooth-slider" className="text-[#97A8B8]">
                          Slope smoothing
                        </label>
                        <span className="font-mono text-[#F1F5F8] tabular-nums">
                          {terrainSmooth}%
                        </span>
                      </div>
                      <input
                        id="terrain-smooth-slider"
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={terrainSmooth}
                        onChange={(e) => setTerrainSmooth(Number(e.target.value))}
                        className="studio-slider w-full"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <label htmlFor="terrain-water-slider" className="text-[#97A8B8]">
                          Water level
                        </label>
                        <span className="font-mono text-[#F1F5F8] tabular-nums">
                          {terrainWaterLevel === 0 ? 'Off' : `${terrainWaterLevel}%`}
                        </span>
                      </div>
                      <input
                        id="terrain-water-slider"
                        type="range"
                        min={0}
                        max={55}
                        step={1}
                        value={terrainWaterLevel}
                        onChange={(e) => setTerrainWaterLevel(Number(e.target.value))}
                        className="studio-slider w-full"
                      />
                    </div>

                    <div className="space-y-2 pt-0.5">
                      <label className="flex items-center gap-2.5 text-xs text-[#C6D4E0] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={terrainTrees}
                          disabled={terrainStyle === 'heightmap'}
                          onChange={(e) => setTerrainTrees(e.target.checked)}
                          className="w-4 h-4 accent-[#E59A38] rounded disabled:cursor-not-allowed"
                        />
                        <span>Standing trees (upright trunks &amp; leaves)</span>
                      </label>

                      <label className="flex items-center gap-2.5 text-xs text-[#C6D4E0] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={terrainTrimSky}
                          disabled={terrainStyle === 'heightmap'}
                          onChange={(e) => setTerrainTrimSky(e.target.checked)}
                          className="w-4 h-4 accent-[#E59A38] rounded disabled:cursor-not-allowed"
                        />
                        <span>Trim sky horizon (open peak skyline)</span>
                      </label>

                      <label className="flex items-center gap-2.5 text-xs text-[#C6D4E0] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={terrainStrata}
                          onChange={(e) => setTerrainStrata(e.target.checked)}
                          className="w-4 h-4 accent-[#E59A38] rounded"
                        />
                        <span>Natural soil, sand, snow &amp; rock strata</span>
                      </label>
                    </div>
                  </div>
                )}
              </section>

              {/* 2b. Single-block sculpt (e.g. 100% End Rod statue) */}
              <section className="p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                    Single-block sculpt
                  </h2>
                  {!monoBlockId && (
                    <button
                      type="button"
                      onClick={() => handleSelectMonoBlock('minecraft:end_rod')}
                      className="text-xs font-medium text-[#E59A38] hover:text-[#F2AD4E] cursor-pointer whitespace-nowrap"
                    >
                      Try End Rod
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-2.5 text-xs text-[#C6D4E0] cursor-pointer">
                  <input
                    id="mono-mode-checkbox"
                    type="checkbox"
                    checked={Boolean(monoBlockId)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        handleSelectMonoBlock('minecraft:end_rod');
                      } else {
                        setMonoBlockId(null);
                      }
                    }}
                    className="w-4 h-4 accent-[#E59A38] rounded"
                  />
                  <span>Build with 1 block only</span>
                </label>

                {monoBlockId && (
                  <div className="space-y-3 pt-1">
                    <div>
                      <div className="text-[11px] text-[#97A8B8] mb-1.5">
                        Sculpture material
                      </div>
                      <div
                        role="group"
                        aria-label="Single block material presets"
                        className="grid grid-cols-3 gap-1"
                      >
                        {MONO_BLOCK_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSelectMonoBlock(preset.id)}
                            aria-pressed={monoBlockId === preset.id}
                            className={`py-1 px-1.5 text-[11px] font-medium rounded border transition-colors whitespace-nowrap truncate cursor-pointer ${
                              monoBlockId === preset.id
                                ? 'bg-[#E59A38]/18 border-[#E59A38]/55 text-[#F2AD4E]'
                                : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:bg-[#172029] hover:text-[#F1F5F8]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="mono-block-select"
                        className="block text-[11px] text-[#97A8B8] mb-1"
                      >
                        Or choose any block
                      </label>
                      <select
                        id="mono-block-select"
                        value={monoBlockId}
                        onChange={(e) => handleSelectMonoBlock(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
                      >
                        {MINECRAFT_BLOCKS.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="text-[11px] text-[#97A8B8] mb-1.5">
                        Sculpt pattern
                      </div>
                      <div
                        role="group"
                        aria-label="Single block sculpt pattern"
                        className="grid grid-cols-3 gap-0.5 p-0.5 bg-[#0E1318] border border-[#232E38] rounded-md"
                      >
                        {(
                          [
                            ['light_sculpt', 'Light sculpt'],
                            ['outline', 'Outline'],
                            ['silhouette', 'Silhouette'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setMonoPattern(id)}
                            aria-pressed={monoPattern === id}
                            className={`py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              monoPattern === id
                                ? 'bg-[#1F2B36] text-[#F1F5F8]'
                                : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="mono-threshold-slider" className="text-[#97A8B8]">
                          Cutout threshold
                        </label>
                        <span className="font-mono text-[#F1F5F8] tabular-nums">
                          {monoThreshold}%
                        </span>
                      </div>
                      <input
                        id="mono-threshold-slider"
                        type="range"
                        min={5}
                        max={90}
                        step={1}
                        value={monoThreshold}
                        onChange={(e) => setMonoThreshold(Number(e.target.value))}
                        className="studio-slider w-full"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 text-xs text-[#C6D4E0] cursor-pointer">
                      <input
                        id="mono-backing-checkbox"
                        type="checkbox"
                        checked={monoBacking}
                        onChange={(e) => setMonoBacking(e.target.checked)}
                        className="w-4 h-4 accent-[#E59A38] rounded"
                      />
                      <span>Add dark backdrop</span>
                    </label>

                    <p className="text-[11px] text-[#8C9FB0] leading-relaxed">
                      {monoBlockId === 'minecraft:end_rod'
                        ? 'Exports upright glowing End Rods (facing_direction=1) floating in 3D space.'
                        : monoPattern === 'light_sculpt'
                        ? 'Bright highlights pack densely while dark areas open into negative space.'
                        : monoPattern === 'outline'
                        ? 'Traces sharp edges, armor plates, and silhouettes as a wireframe.'
                        : 'Fills the full carved shape using only the selected block.'}
                    </p>
                  </div>
                )}
              </section>

              {/* 3. Dimensions & Geometry */}
              <section className="p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                    Dimensions
                  </h2>
                  {exceedsTileLimit && (
                    <span className="text-[11px] font-mono text-[#E59A38]">
                      Auto-tiled
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-1" role="group" aria-label="Size presets">
                  {(
                    [
                      [32, '32', '32 blocks wide'],
                      [96, '96', '96 blocks wide (Large)'],
                      [192, '192', '192 blocks wide (Epic)'],
                      [320, '320', '320 blocks wide (Titan maximum)'],
                    ] as const
                  ).map(([val, label, title]) => (
                    <button
                      key={val}
                      type="button"
                      title={title}
                      onClick={() => {
                        setWidth(val);
                        if (mode === 'statue' && val >= 96 && depth < 16) {
                          setDepth(Math.min(48, Math.round(val * 0.22)));
                        }
                      }}
                      aria-pressed={width === val}
                      className={`py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        width === val
                          ? 'bg-[#E59A38]/18 border-[#E59A38]/55 text-[#F2AD4E] font-medium'
                          : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:bg-[#172029] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="width-slider" className="text-[#97A8B8]">
                      Width
                    </label>
                    <span className="font-mono text-[#F1F5F8] tabular-nums">
                      {width} blocks
                    </span>
                  </div>
                  <input
                    id="width-slider"
                    type="range"
                    min={8}
                    max={MAX_WIDTH_BLOCKS}
                    step={2}
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="depth-slider" className="text-[#97A8B8]">
                      {depthLabel}
                    </label>
                    <span className="font-mono text-[#F1F5F8] tabular-nums">
                      {depth} blocks
                    </span>
                  </div>
                  <input
                    id="depth-slider"
                    type="range"
                    min={depthMin}
                    max={depthMax}
                    step={1}
                    value={Math.max(depthMin, Math.min(depthMax, depth))}
                    onChange={(e) => setDepth(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <label
                    htmlFor="facing-select"
                    className="block text-xs text-[#97A8B8] mb-1.5"
                  >
                    Facing direction
                  </label>
                  <select
                    id="facing-select"
                    value={facing}
                    onChange={(e) => setFacing(e.target.value as FacingDirection)}
                    className="w-full px-2.5 py-1.5 text-sm bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
                  >
                    {FACINGS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="alpha-slider" className="text-[#97A8B8]">
                      Transparency cutout
                    </label>
                    <span className="font-mono text-[#F1F5F8] tabular-nums">
                      {alphaThreshold}
                    </span>
                  </div>
                  <input
                    id="alpha-slider"
                    type="range"
                    min={16}
                    max={250}
                    step={2}
                    value={alphaThreshold}
                    onChange={(e) => setAlphaThreshold(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <label
                    className={`flex items-center gap-2.5 text-xs cursor-pointer ${
                      isAiryMono ? 'text-[#5D6E7E] cursor-not-allowed' : 'text-[#C6D4E0]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={hollow && !isAiryMono}
                      disabled={isAiryMono}
                      onChange={(e) => setHollow(e.target.checked)}
                      className="w-4 h-4 accent-[#E59A38] rounded disabled:cursor-not-allowed"
                    />
                    <span>
                      Hollow interior
                      {isAiryMono ? (
                        <span className="text-[#5D6E7E] ml-1">(off for airy blocks)</span>
                      ) : (
                        grid.hollowedCount > 0 && (
                          <span className="text-[#7E92A4] font-mono ml-1 tabular-nums">
                            (-{grid.hollowedCount.toLocaleString()})
                          </span>
                        )
                      )}
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-[#C6D4E0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dither}
                      onChange={(e) => setDither(e.target.checked)}
                      className="w-4 h-4 accent-[#E59A38] rounded"
                    />
                    <span>Floyd-Steinberg dithering</span>
                  </label>

                  {is3DMode && (
                    <>
                      {mode !== 'terrain' && (
                        <label className="flex items-center gap-2.5 text-xs text-[#C6D4E0] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={smoothHeight}
                            onChange={(e) => setSmoothHeight(e.target.checked)}
                            className="w-4 h-4 accent-[#E59A38] rounded"
                          />
                          <span>Smooth slopes &amp; curves</span>
                        </label>
                      )}

                      <label className="flex items-center gap-2.5 text-xs text-[#C6D4E0] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={invertDepth}
                          onChange={(e) => setInvertDepth(e.target.checked)}
                          className="w-4 h-4 accent-[#E59A38] rounded"
                        />
                        <span>Invert depth (dark stands higher)</span>
                      </label>
                    </>
                  )}

                  {mode === 'statue' && (
                    <label
                      className={`flex items-center gap-2.5 text-xs cursor-pointer ${
                        monoBlockId ? 'text-[#5D6E7E] cursor-not-allowed' : 'text-[#C6D4E0]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={addPedestal && !monoBlockId}
                        disabled={Boolean(monoBlockId)}
                        onChange={(e) => setAddPedestal(e.target.checked)}
                        className="w-4 h-4 accent-[#E59A38] rounded disabled:cursor-not-allowed"
                      />
                      <span>
                        Add stone pedestal base
                        {monoBlockId && (
                          <span className="text-[#5D6E7E] ml-1">(off in 1-block mode)</span>
                        )}
                      </span>
                    </label>
                  )}
                </div>
              </section>

              {/* 4. Block Palette Preset */}
              <section className="p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                    Block palette
                  </h2>
                  {monoBlockId ? (
                    <button
                      type="button"
                      onClick={() => setMonoBlockId(null)}
                      className="text-xs font-medium text-[#E59A38] hover:text-[#F2AD4E] cursor-pointer"
                    >
                      Use full palette
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('palette')}
                      className="text-xs font-medium text-[#E59A38] hover:text-[#F2AD4E] cursor-pointer"
                    >
                      Customize ({activeBlocks.length})
                    </button>
                  )}
                </div>
                {monoBlockId && (
                  <p className="text-[11px] text-[#8C9FB0]">
                    Overridden by single-block sculpt mode.
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {PALETTE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePresetChange(preset.id)}
                      aria-pressed={palettePreset === preset.id}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        palettePreset === preset.id
                          ? 'bg-[#E59A38]/18 border-[#E59A38]/50 text-[#F2AD4E]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8] hover:bg-[#172029]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                {swapCount > 0 && (
                  <div className="flex items-center justify-between text-[11px] text-[#E59A38] pt-0.5">
                    <span>
                      {swapCount} block {swapCount === 1 ? 'swap' : 'swaps'} active
                    </span>
                    <button
                      type="button"
                      onClick={() => setBlockSwaps({})}
                      className="underline hover:text-[#F2AD4E] cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </section>

              {/* 5. Pack Details (collapsible) */}
              <section className="p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => setMetaOpen((v) => !v)}
                  aria-expanded={metaOpen}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="font-display text-sm font-semibold text-[#F1F5F8]">
                    Pack details
                  </span>
                  {metaOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#8C9FB0]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#8C9FB0]" aria-hidden="true" />
                  )}
                </button>

                {metaOpen && (
                  <div className="mt-3 space-y-3">
                    <div>
                      <label
                        htmlFor="pack-name-input"
                        className="block text-xs text-[#97A8B8] mb-1"
                      >
                        Pack name
                      </label>
                      <input
                        id="pack-name-input"
                        type="text"
                        value={packName}
                        onChange={(e) => setPackName(e.target.value)}
                        maxLength={48}
                        className="w-full px-2.5 py-1.5 text-sm bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="namespace-input"
                        className="block text-xs text-[#97A8B8] mb-1"
                      >
                        Structure namespace
                      </label>
                      <input
                        id="namespace-input"
                        type="text"
                        value={namespace}
                        onChange={(e) => setNamespace(e.target.value)}
                        maxLength={24}
                        className="w-full px-2.5 py-1.5 text-sm font-mono bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="pack-desc-input"
                        className="block text-xs text-[#97A8B8] mb-1"
                      >
                        Description
                      </label>
                      <textarea
                        id="pack-desc-input"
                        rows={2}
                        value={packDesc}
                        onChange={(e) => setPackDesc(e.target.value)}
                        maxLength={140}
                        className="w-full px-2.5 py-1.5 text-sm bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] resize-none focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* 6. Saved Builds (localStorage) */}
              <section className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSavedOpen((v) => !v)}
                    aria-expanded={savedOpen}
                    className="flex-1 flex items-center justify-between text-left cursor-pointer"
                  >
                    <span className="font-display text-sm font-semibold text-[#F1F5F8]">
                      Saved builds
                      {savedBuilds.length > 0 && (
                        <span className="ml-1.5 text-[11px] font-mono font-normal text-[#7E92A4] tabular-nums">
                          {savedBuilds.length}
                        </span>
                      )}
                    </span>
                    {savedOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#8C9FB0]" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#8C9FB0]" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveBuild}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#F2AD4E] bg-[#E59A38]/12 border border-[#E59A38]/35 rounded-md hover:bg-[#E59A38]/20 transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    Save current setup
                  </button>
                </div>

                {savedNotice && (
                  <p className="mt-2 text-[11px] text-[#3FB984] leading-snug">
                    {savedNotice}
                  </p>
                )}

                {savedOpen && (
                  <div className="mt-3 space-y-2">
                    {savedBuilds.length === 0 ? (
                      <p className="text-xs text-[#8C9FB0]">
                        Save your favorite dimensions, tuning, and palette swaps to reuse later.
                      </p>
                    ) : (
                      savedBuilds.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 p-2 rounded-md border border-[#232E38] bg-[#0E1318]"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#F1F5F8] truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] font-mono text-[#7E92A4] tabular-nums">
                              {item.mode} · {item.dimensionsLabel}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleLoadBuild(item)}
                            className="px-2 py-1 text-[11px] font-medium text-[#F2AD4E] bg-[#161E26] border border-[#2A3743] rounded hover:bg-[#E59A38]/18 transition-colors cursor-pointer shrink-0"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            onClick={() => handleDeleteBuild(item.id)}
                            className="p-1 text-[#7E92A4] hover:text-[#F07178] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </section>
            </div>
          </aside>

          {/* Main 3D / 2D Studio Viewport */}
          <main className="shrink-0 w-full min-w-0 h-[360px] sm:h-[480px] lg:flex-1 lg:h-full relative bg-[#0B0F13]">
            <VoxelViewport3D
              grid={grid}
              showGridFloor={showGridFloor}
              onToggleGridFloor={() => setShowGridFloor((v) => !v)}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              maxLayer={maxLayer}
              onChangeMaxLayer={setMaxLayer}
              requestedLighting={requestedLighting}
              children2D={<BlueprintView2D grid={grid} showGrid={showGridFloor} />}
            />
          </main>
        </div>
        </div>
      )}

      {mainSection === 'building' && activeTab === 'merger' && (
        <MultiPhotoPanel
          layers={mergerLayers}
          merged={mergedScene}
          selectedLayerId={selectedMergerLayerId}
          onSelectLayer={setSelectedMergerLayerId}
          onAddFiles={handleAddMergerFiles}
          onAddSample={handleAddMergerSample}
          onAddGalleryItem={handleAddMergerGalleryItem}
          onOpenGallery={() => setGalleryModalMode('scene')}
          onAddPrefab={handleAddMergerPrefab}
          onUpdateLayer={handleUpdateMergerLayer}
          onRemoveLayer={handleRemoveMergerLayer}
          onDuplicateLayer={handleDuplicateMergerLayer}
          onReorderLayer={handleReorderMergerLayer}
          onApplyPreset={handleApplyMergerPreset}
          onAutoCreate={handleAutoCreate}
          onUndo={handleUndoMerger}
          onRedo={handleRedoMerger}
          canUndo={historyPast.length > 0}
          canRedo={historyFuture.length > 0}
          overlapMode={mergeOverlapMode}
          onChangeOverlapMode={setMergeOverlapMode}
          sceneName={mergerSceneName}
          onChangeSceneName={setMergerSceneName}
          sampleItems={sampleItems.map(({ tpl, buffer, previewUrl }) => ({
            id: tpl.id,
            name: tpl.name,
            buffer,
            previewUrl,
            defaultMode: tpl.defaultMode,
            defaultWidth: tpl.defaultWidth,
            defaultDepth: tpl.defaultDepth,
          }))}
          uploadError={mergerUploadError}
          onExportMerged={() => {
            setExportSource('merger');
            setExportOpen(true);
          }}
          onApplyAiActions={handleApplyAiActions}
          fitSignal={fitSignal}
          isAdmin={isAdmin}
          cloudAdminLayers={cloudAdminLayers}
          onCloudAdminLayersChange={setCloudAdminLayers}
          onLoadCloudAdminLayer={handleLoadCloudAdminLayer}
          onSyncLayerToCloud={handleSyncLayerToCloud}
        />
      )}

      {mainSection === 'building' && activeTab === 'hexbase' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="shrink-0 px-4 py-2 bg-[#0E1318] border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Hex Base mode"
              className="inline-flex items-center p-0.5 rounded-lg bg-[#12181E] border border-[#232E38]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={hexSubView === 'citadels'}
                onClick={() => setHexSubView('citadels')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  hexSubView === 'citadels'
                    ? 'bg-[#E59A38] text-[#141008]'
                    : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                }`}
              >
                6 Citadel Concepts
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={hexSubView === 'classic'}
                onClick={() => setHexSubView('classic')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  hexSubView === 'classic'
                    ? 'bg-[#1F2B36] text-[#F1F5F8]'
                    : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                }`}
              >
                Classic 3-Tier Base
              </button>
            </div>
            <span className="text-[11px] text-[#8C9FB0] hidden sm:inline">
              {hexSubView === 'citadels'
                ? 'Interactive 3D · Blueprint · Exploded Layers · Siege HUD · Material Splicer'
                : 'Full 250-block 3-tier Bedrock mega-base command generator'}
            </span>
          </div>

          {hexExportError && (
            <div
              role="alert"
              className="shrink-0 px-4 py-2 bg-[#2B1517] border-b border-[#6E2C30] text-xs text-[#F5A3A3] flex items-center justify-between gap-2"
            >
              <span>{hexExportError}</span>
              <button
                type="button"
                onClick={() => setHexExportError(null)}
                className="text-[11px] font-medium underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {hexSubView === 'citadels' ? (
            <HexShowcasePanel
              onExportCitadel={(c) => void handleExportCitadel(c)}
              exporting={exportingCitadel}
            />
          ) : (
            <HexBasePanel
              config={hexConfig}
              onChangeConfig={setHexConfig}
              builtPack={builtHexPack}
              building={buildingHexPack}
              onDownloadPack={() => void handleDownloadHexPack()}
            />
          )}
        </div>
      )}

      {mainSection === 'building' && activeTab === 'palette' && (
        <PalettePanel
          grid={grid}
          baseCounts={baseGrid.counts}
          enabledCategories={enabledCategories}
          disabledBlockIds={disabledBlockIds}
          blockSwaps={blockSwaps}
          onToggleBlock={handleToggleBlock}
          onSwapBlock={handleSwapBlock}
          onClearSwaps={() => setBlockSwaps({})}
          onEnableAll={() => handlePresetChange('all')}
          onResetCustom={() => setDisabledBlockIds(new Set())}
          packName={packName}
        />
      )}

      {mainSection === 'building' && activeTab === 'guide' && (
        <GuidePanel
          structureCommand={liveStructureCmd}
          functionCommand={liveFunctionCmd}
          clearCommand={liveClearCmd}
          packFilename={`${currentSlug}.mcpack`}
          grid={grid}
          onExportClick={() => {
            setExportSource('studio');
            setExportOpen(true);
          }}
        />
      )}

      </div>
      </div>

      {/* Blocky Command Deck quick hotbar (Balanced · 1-2 GB RAM) */}
      {resolvedTier === 'command' && (
        <nav
          aria-label="Command deck hotbar"
          className="bs-command-hotbar shrink-0 px-2 py-1.5 flex items-center justify-center gap-2 overflow-x-auto"
        >
          {mainNavItems.map(({ id, label, shortLabel, Icon }) => {
            const active = mainSection === id;
            return (
              <button
                key={id}
                type="button"
                data-active={active}
                aria-label={label}
                onClick={() => setMainSection(id)}
                className={`bs-hotbar-slot min-w-[74px] sm:min-w-[92px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded text-[10px] font-semibold transition-colors cursor-pointer shrink-0 ${
                  active ? 'text-[#EEF2F8]' : 'text-[#A2AEC2] hover:text-[#EEF2F8]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active
                      ? id === 'addons'
                        ? 'text-[#00F0FF]'
                        : id === 'worlds'
                          ? 'text-[#22C55E]'
                          : 'text-[#E59A38]'
                      : ''
                  }`}
                  aria-hidden="true"
                />
                <span className="leading-none whitespace-nowrap">{shortLabel}</span>
              </button>
            );
          })}
          {mainSection === 'building' && (
            <button
              type="button"
              onClick={handlePrimaryExport}
              className="bs-hotbar-slot min-w-[68px] sm:min-w-[82px] flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded text-[10px] font-semibold text-[#4ADE80] hover:text-[#86EFAC] transition-colors cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="leading-none whitespace-nowrap">Export</span>
            </button>
          )}
        </nav>
      )}

      <UiDesignLayerSlot slot="bottom_ribbon" onNavigateTab={navigateFromDesignTab} />
      <UiDesignLayerSlot slot="floating_badge" onNavigateTab={navigateFromDesignTab} />
      <OfflineIndicator />
      <AdminDesignDrawer />

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        builtPack={builtPack}
        building={buildingPack}
        error={buildError}
        grid={activeExportGrid}
        packName={activeExportName}
        gameCompat={gameCompat}
        onGameCompatChange={setGameCompat}
      />

      <GalleryModal
        open={galleryModalMode !== null}
        context={galleryModalMode === 'scene' ? 'scene' : 'structure'}
        onClose={() => setGalleryModalMode(null)}
        onSelectItem={(item) =>
          galleryModalMode === 'scene'
            ? handleAddMergerGalleryItem(item)
            : handleSelectGalleryForStudio(item)
        }
      />
    </div>
  );
}
