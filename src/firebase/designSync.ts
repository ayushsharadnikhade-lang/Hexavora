import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './config';
import {
  DEFAULT_SITE_DESIGN,
  sanitizeSiteDesignConfig,
  sanitizeUiDesignLayer,
  sortUiDesignLayers,
  type SiteDesignConfig,
  type SiteDesignDoc,
  type UiDesignLayerDoc,
  type UiDesignLayerInput,
} from '../ui/designConfig';

export const SITE_CONFIG_COLLECTION = 'siteConfig';
export const SITE_DESIGN_DOC_ID = 'design';
export const UI_DESIGN_LAYERS_COLLECTION = 'uiDesignLayers';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof val.toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapSiteDesignDoc(data: DocumentData): SiteDesignDoc {
  const clean = sanitizeSiteDesignConfig(data as Partial<SiteDesignConfig>);
  return {
    ...clean,
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapUiLayerDoc(id: string, data: DocumentData): UiDesignLayerDoc {
  const clean = sanitizeUiDesignLayer(data as Partial<UiDesignLayerInput>);
  return {
    ...clean,
    id,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function fetchSiteDesign(): Promise<SiteDesignConfig> {
  const ref = doc(db, SITE_CONFIG_COLLECTION, SITE_DESIGN_DOC_ID);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return { ...DEFAULT_SITE_DESIGN };
    return mapSiteDesignDoc(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${SITE_CONFIG_COLLECTION}/${SITE_DESIGN_DOC_ID}`);
    return { ...DEFAULT_SITE_DESIGN };
  }
}

export function subscribeSiteDesign(
  onUpdate: (config: SiteDesignConfig) => void,
  onError?: (err: Error) => void
): () => void {
  const ref = doc(db, SITE_CONFIG_COLLECTION, SITE_DESIGN_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate({ ...DEFAULT_SITE_DESIGN });
        return;
      }
      onUpdate(mapSiteDesignDoc(snap.data()));
    },
    (error) => {
      try {
        handleFirestoreError(
          error,
          OperationType.GET,
          `${SITE_CONFIG_COLLECTION}/${SITE_DESIGN_DOC_ID}`
        );
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function publishSiteDesign(config: SiteDesignConfig): Promise<SiteDesignDoc> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with your Admin Google account to publish UI/UX changes.');
  }
  const clean = sanitizeSiteDesignConfig(config);
  const path = `${SITE_CONFIG_COLLECTION}/${SITE_DESIGN_DOC_ID}`;
  const ref = doc(db, SITE_CONFIG_COLLECTION, SITE_DESIGN_DOC_ID);
  try {
    await setDoc(ref, {
      ...clean,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    return {
      ...clean,
      updatedBy: user.uid,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export function subscribeUiDesignLayers(
  isAdmin: boolean,
  onUpdate: (layers: UiDesignLayerDoc[]) => void,
  onError?: (err: Error) => void
): () => void {
  const colRef = collection(db, UI_DESIGN_LAYERS_COLLECTION);
  const q = isAdmin
    ? query(colRef, limit(40))
    : query(colRef, where('enabled', '==', true), limit(30));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapUiLayerDoc(d.id, d.data()));
      onUpdate(sortUiDesignLayers(items));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, UI_DESIGN_LAYERS_COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

function generateLayerId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `ui_${Date.now()}_${rand}`;
}

export async function createUiDesignLayer(
  input: UiDesignLayerInput
): Promise<UiDesignLayerDoc> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with your Admin Google account to add UI layers.');
  }
  const id = generateLayerId();
  const clean = sanitizeUiDesignLayer(input);
  const path = `${UI_DESIGN_LAYERS_COLLECTION}/${id}`;
  const ref = doc(db, UI_DESIGN_LAYERS_COLLECTION, id);
  try {
    await setDoc(ref, {
      ...clean,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...clean,
      id,
      createdBy: user.uid,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
}

const VALID_DOC_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
function assertValidDocId(id: string): void {
  if (!VALID_DOC_ID_RE.test(id)) {
    throw new Error('Invalid UI layer identifier.');
  }
}

export async function updateUiDesignLayer(
  id: string,
  patch: Partial<UiDesignLayerInput>,
  existing: UiDesignLayerDoc
): Promise<UiDesignLayerDoc> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with your Admin Google account to edit UI layers.');
  }
  assertValidDocId(id);
  const merged = sanitizeUiDesignLayer({
    title: patch.title ?? existing.title,
    body: patch.body ?? existing.body,
    slot: patch.slot ?? existing.slot,
    ctaLabel: patch.ctaLabel ?? existing.ctaLabel,
    ctaTab: patch.ctaTab ?? existing.ctaTab,
    bgHex: patch.bgHex ?? existing.bgHex,
    textHex: patch.textHex ?? existing.textHex,
    borderHex: patch.borderHex ?? existing.borderHex,
    order: patch.order ?? existing.order,
    enabled: patch.enabled ?? existing.enabled,
  });
  const path = `${UI_DESIGN_LAYERS_COLLECTION}/${id}`;
  const ref = doc(db, UI_DESIGN_LAYERS_COLLECTION, id);
  try {
    await updateDoc(ref, {
      title: merged.title,
      body: merged.body,
      slot: merged.slot,
      ctaLabel: merged.ctaLabel,
      ctaTab: merged.ctaTab,
      bgHex: merged.bgHex,
      textHex: merged.textHex,
      borderHex: merged.borderHex,
      order: merged.order,
      enabled: merged.enabled,
      updatedAt: serverTimestamp(),
    });
    return {
      ...existing,
      ...merged,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function deleteUiDesignLayer(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with your Admin Google account to delete UI layers.');
  }
  assertValidDocId(id);
  const path = `${UI_DESIGN_LAYERS_COLLECTION}/${id}`;
  const ref = doc(db, UI_DESIGN_LAYERS_COLLECTION, id);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}
