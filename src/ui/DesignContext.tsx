import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '../firebase/AuthContext';
import { useAccess } from './AccessContext';
import {
  createUiDesignLayer,
  deleteUiDesignLayer,
  publishSiteDesign,
  subscribeSiteDesign,
  subscribeUiDesignLayers,
  updateUiDesignLayer,
} from '../firebase/designSync';
import {
  computeDesignCssVars,
  configsEqual,
  DEFAULT_SITE_DESIGN,
  isCustomColorConfig,
  isLightHex,
  sanitizeSiteDesignConfig,
  type DesignPreset,
  type SiteDesignConfig,
  type UiDesignLayerDoc,
  type UiDesignLayerInput,
} from './designConfig';

interface DesignContextValue {
  liveConfig: SiteDesignConfig;
  draftConfig: SiteDesignConfig;
  activeConfig: SiteDesignConfig;
  hasDraftChanges: boolean;
  uiLayers: UiDesignLayerDoc[];
  designerOpen: boolean;
  publishing: boolean;
  publishError: string | null;
  publishSuccess: string | null;
  layerBusyId: string | null;
  layerError: string | null;
  openDesigner: () => void;
  closeDesigner: () => void;
  updateDraft: (patch: Partial<SiteDesignConfig>) => void;
  applyPreset: (preset: DesignPreset) => void;
  discardDraft: () => void;
  resetDraftToDefaults: () => void;
  publishDraft: () => Promise<void>;
  addLayer: (input: UiDesignLayerInput) => Promise<boolean>;
  editLayer: (id: string, patch: Partial<UiDesignLayerInput>) => Promise<boolean>;
  removeLayer: (id: string) => Promise<void>;
  moveLayerOrder: (id: string, dir: -1 | 1) => Promise<void>;
}

const DEFAULT_VALUE: DesignContextValue = {
  liveConfig: DEFAULT_SITE_DESIGN,
  draftConfig: DEFAULT_SITE_DESIGN,
  activeConfig: DEFAULT_SITE_DESIGN,
  hasDraftChanges: false,
  uiLayers: [],
  designerOpen: false,
  publishing: false,
  publishError: null,
  publishSuccess: null,
  layerBusyId: null,
  layerError: null,
  openDesigner: () => {},
  closeDesigner: () => {},
  updateDraft: () => {},
  applyPreset: () => {},
  discardDraft: () => {},
  resetDraftToDefaults: () => {},
  publishDraft: async () => {},
  addLayer: async () => false,
  editLayer: async () => false,
  removeLayer: async () => {},
  moveLayerOrder: async () => {},
};

function friendlyDesignError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const msg = err.message.trim();
  if (!msg) return fallback;
  // Never surface raw Firestore diagnostic JSON containing authInfo/email/uid to the UI banner.
  if (msg.startsWith('{') && (msg.includes('"authInfo"') || msg.includes('"operationType"'))) {
    return fallback;
  }
  return msg;
}

const DesignContext = createContext<DesignContextValue>(DEFAULT_VALUE);

export function DesignProvider({ children }: { children: ReactNode }) {
  const { authReady, isAdmin } = useAuth();
  const { isDeveloper } = useAccess();
  const canDraftDesign = isAdmin || isDeveloper;
  const [liveConfig, setLiveConfig] = useState<SiteDesignConfig>(DEFAULT_SITE_DESIGN);
  const [draftConfig, setDraftConfig] = useState<SiteDesignConfig>(DEFAULT_SITE_DESIGN);
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const [uiLayers, setUiLayers] = useState<UiDesignLayerDoc[]>([]);
  const [designerOpen, setDesignerOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);
  const [layerBusyId, setLayerBusyId] = useState<string | null>(null);
  const [layerError, setLayerError] = useState<string | null>(null);
  const publishTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (publishTimerRef.current !== null) {
        window.clearTimeout(publishTimerRef.current);
      }
    };
  }, []);

  // Track browser connectivity so offline loads skip doomed streaming requests
  const [isOnline, setIsOnline] = useState<boolean>(
    () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false)
  );
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Live subscription to global published site design
  useEffect(() => {
    if (!authReady || !isOnline) return;
    const unsub = subscribeSiteDesign(
      (next) => {
        setLiveConfig(next);
        if (!dirtyRef.current) {
          setDraftConfig(next);
        }
      },
      () => {
        // Silently retain defaults if offline or rules aren't reachable yet
      }
    );
    return unsub;
  }, [authReady, isOnline]);

  // Live subscription to editable UI/UX layers (admins see hidden drafts too)
  useEffect(() => {
    if (!authReady || !isOnline) return;
    const unsub = subscribeUiDesignLayers(
      isAdmin,
      (items) => {
        setUiLayers(items);
      },
      () => {
        // Keep current list on transient network failure
      }
    );
    return unsub;
  }, [authReady, isAdmin, isOnline]);

  const activeConfig = canDraftDesign && dirty ? draftConfig : liveConfig;
  const hasDraftChanges = canDraftDesign && !configsEqual(draftConfig, liveConfig);

  // Push custom design CSS tokens onto <html> cleanly
  useEffect(() => {
    const root = document.documentElement;
    const vars = computeDesignCssVars(activeConfig);
    for (const [k, v] of Object.entries(vars)) {
      root.style.setProperty(k, v);
    }
    if (isCustomColorConfig(activeConfig)) {
      root.dataset.customDesign = 'true';
      root.dataset.customTone = isLightHex(activeConfig.bgHex) ? 'light' : 'dark';
    } else {
      delete root.dataset.customDesign;
      delete root.dataset.customTone;
    }
    if (activeConfig.radiusPx !== DEFAULT_SITE_DESIGN.radiusPx) {
      root.dataset.customRadius = 'true';
    } else {
      delete root.dataset.customRadius;
    }
    if (activeConfig.fontScale !== 1) {
      root.dataset.customScale = 'true';
    } else {
      delete root.dataset.customScale;
    }
  }, [activeConfig]);

  const openDesigner = useCallback(() => {
    setPublishError(null);
    setPublishSuccess(null);
    setLayerError(null);
    setDesignerOpen(true);
  }, []);

  const closeDesigner = useCallback(() => {
    setDesignerOpen(false);
  }, []);

  const updateDraft = useCallback((patch: Partial<SiteDesignConfig>) => {
    setPublishSuccess(null);
    setPublishError(null);
    setDirty(true);
    setDraftConfig((prev) => sanitizeSiteDesignConfig({ ...prev, ...patch }));
  }, []);

  const applyPreset = useCallback((preset: DesignPreset) => {
    setPublishSuccess(null);
    setPublishError(null);
    setDirty(true);
    setDraftConfig((prev) =>
      sanitizeSiteDesignConfig({
        ...prev,
        useCustomColors: true,
        ...preset.colors,
        radiusPx: preset.radiusPx,
      })
    );
  }, []);

  const discardDraft = useCallback(() => {
    setDraftConfig(liveConfig);
    setDirty(false);
    setPublishError(null);
    setPublishSuccess(null);
  }, [liveConfig]);

  const resetDraftToDefaults = useCallback(() => {
    setDraftConfig({ ...DEFAULT_SITE_DESIGN });
    setDirty(true);
    setPublishError(null);
    setPublishSuccess(null);
  }, []);

  const publishDraft = useCallback(async () => {
    if (!isAdmin) {
      setPublishError(
        isDeveloper
          ? 'Preview updated locally. Connect your verified owner Google account below to publish globally to all users.'
          : 'Only the verified Admin can publish UI/UX changes.'
      );
      return;
    }
    setPublishing(true);
    setPublishError(null);
    setPublishSuccess(null);
    try {
      const saved = await publishSiteDesign(draftConfig);
      setLiveConfig(saved);
      setDraftConfig(saved);
      setDirty(false);
      setPublishSuccess('Published live to all users.');
      if (publishTimerRef.current !== null) {
        window.clearTimeout(publishTimerRef.current);
      }
      publishTimerRef.current = window.setTimeout(() => {
        setPublishSuccess(null);
        publishTimerRef.current = null;
      }, 3500);
    } catch (err) {
      setPublishError(friendlyDesignError(err, 'Could not publish changes. Please try again.'));
    } finally {
      setPublishing(false);
    }
  }, [draftConfig, isAdmin]);

  const addLayer = useCallback(
    async (input: UiDesignLayerInput): Promise<boolean> => {
      if (!isAdmin) return false;
      setLayerBusyId('new');
      setLayerError(null);
      try {
        await createUiDesignLayer(input);
        return true;
      } catch (err) {
        setLayerError(friendlyDesignError(err, 'Could not create UI layer. Please try again.'));
        return false;
      } finally {
        setLayerBusyId(null);
      }
    },
    [isAdmin]
  );

  const editLayer = useCallback(
    async (id: string, patch: Partial<UiDesignLayerInput>): Promise<boolean> => {
      if (!isAdmin) return false;
      const existing = uiLayers.find((l) => l.id === id);
      if (!existing) return false;
      setLayerBusyId(id);
      setLayerError(null);
      try {
        await updateUiDesignLayer(id, patch, existing);
        return true;
      } catch (err) {
        setLayerError(friendlyDesignError(err, 'Could not update UI layer. Please try again.'));
        return false;
      } finally {
        setLayerBusyId(null);
      }
    },
    [isAdmin, uiLayers]
  );

  const removeLayer = useCallback(
    async (id: string) => {
      if (!isAdmin) return;
      setLayerBusyId(id);
      setLayerError(null);
      try {
        await deleteUiDesignLayer(id);
      } catch (err) {
        setLayerError(friendlyDesignError(err, 'Could not delete UI layer. Please try again.'));
      } finally {
        setLayerBusyId(null);
      }
    },
    [isAdmin]
  );

  const moveLayerOrder = useCallback(
    async (id: string, dir: -1 | 1) => {
      if (!isAdmin) return;
      const existing = uiLayers.find((l) => l.id === id);
      if (!existing) return;
      const nextOrder = Math.max(0, Math.min(50, existing.order + dir));
      if (nextOrder === existing.order) return;
      await editLayer(id, { order: nextOrder });
    },
    [editLayer, isAdmin, uiLayers]
  );

  const value = useMemo<DesignContextValue>(
    () => ({
      liveConfig,
      draftConfig,
      activeConfig,
      hasDraftChanges,
      uiLayers,
      designerOpen,
      publishing,
      publishError,
      publishSuccess,
      layerBusyId,
      layerError,
      openDesigner,
      closeDesigner,
      updateDraft,
      applyPreset,
      discardDraft,
      resetDraftToDefaults,
      publishDraft,
      addLayer,
      editLayer,
      removeLayer,
      moveLayerOrder,
    }),
    [
      liveConfig,
      draftConfig,
      activeConfig,
      hasDraftChanges,
      uiLayers,
      designerOpen,
      publishing,
      publishError,
      publishSuccess,
      layerBusyId,
      layerError,
      openDesigner,
      closeDesigner,
      updateDraft,
      applyPreset,
      discardDraft,
      resetDraftToDefaults,
      publishDraft,
      addLayer,
      editLayer,
      removeLayer,
      moveLayerOrder,
    ]
  );

  return <DesignContext.Provider value={value}>{children}</DesignContext.Provider>;
}

export function useDesign(): DesignContextValue {
  return useContext(DesignContext);
}
