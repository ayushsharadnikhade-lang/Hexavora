import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  detectDeviceTier,
  DEVICE_TIER_PROFILES,
  gatherBrowserDeviceHints,
  readStoredTierMode,
  writeStoredTierMode,
  type DeviceTierId,
  type DeviceTierMode,
  type DeviceTierProfile,
} from './deviceTheme';
import { useDesign } from './DesignContext';
import { useAuth } from '../firebase/AuthContext';

interface ThemeContextValue {
  mode: DeviceTierMode;
  detectedTier: DeviceTierId;
  resolvedTier: DeviceTierId;
  profile: DeviceTierProfile;
  lockedByAdmin: boolean;
  setMode: (next: DeviceTierMode) => void;
}

const DEFAULT_VALUE: ThemeContextValue = {
  mode: 'auto',
  detectedTier: 'workshop',
  resolvedTier: 'workshop',
  profile: DEVICE_TIER_PROFILES.workshop,
  lockedByAdmin: false,
  setMode: () => {},
};

const ThemeContext = createContext<ThemeContextValue>(DEFAULT_VALUE);

export function DeviceThemeProvider({ children }: { children: ReactNode }) {
  const { activeConfig } = useDesign();
  const { isAdmin } = useAuth();
  const [detectedTier] = useState<DeviceTierId>(() =>
    detectDeviceTier(gatherBrowserDeviceHints())
  );
  const [mode, setModeState] = useState<DeviceTierMode>(() => readStoredTierMode());

  const lockedByAdmin = activeConfig.lockTierForUsers && !isAdmin;
  const effectiveMode: DeviceTierMode = lockedByAdmin
    ? activeConfig.defaultTier
    : mode === 'auto' && activeConfig.defaultTier !== 'auto'
    ? activeConfig.defaultTier
    : mode;

  const resolvedTier: DeviceTierId = effectiveMode === 'auto' ? detectedTier : effectiveMode;
  const profile = DEVICE_TIER_PROFILES[resolvedTier];

  const setMode = (next: DeviceTierMode) => {
    if (lockedByAdmin) return;
    setModeState(next);
    writeStoredTierMode(next);
  };

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.uiTier = resolvedTier;
    root.dataset.uiFx = profile.effects;
    root.style.colorScheme = profile.colorScheme;
  }, [resolvedTier, profile.effects, profile.colorScheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode: effectiveMode, detectedTier, resolvedTier, profile, lockedByAdmin, setMode }),
    [effectiveMode, detectedTier, resolvedTier, profile, lockedByAdmin]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useDeviceTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
