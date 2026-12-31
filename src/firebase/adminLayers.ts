import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './config';
import type { MaterialThemeId, PrefabId } from '../mc/prefabs';
import type { LayerRotationY, SceneLayer } from '../mc/sceneMerger';
import { createPrefabLayer } from '../mc/sceneComposer';

import {
  ALLOWED_MATERIAL_THEMES,
  ALLOWED_PREFAB_IDS,
  ADMIN_LAYER_NAME_MAX,
  canEditLayer,
  sanitizeAdminLayerPayload,
  type AdminLayerInput,
} from '../mc/adminLayerRules';

export {
  ALLOWED_MATERIAL_THEMES,
  ALLOWED_PREFAB_IDS,
  ADMIN_LAYER_NAME_MAX,
  canEditLayer,
  sanitizeAdminLayerPayload,
  type AdminLayerInput,
};

export const ADMIN_LAYERS_COLLECTION = 'adminLayers';
export const ADMINS_COLLECTION = 'admins';

export interface AdminLayerDoc extends AdminLayerInput {
  id: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function adminLayerDocToSceneLayer(docItem: AdminLayerDoc): SceneLayer {
  const base = createPrefabLayer(
    docItem.prefabId,
    {
      x: docItem.x,
      y: docItem.y,
      z: docItem.z,
      scale: docItem.scale,
      rotationY: docItem.rotationY,
      materialTheme: docItem.materialTheme,
    },
    1
  );
  return {
    ...base,
    id: `admin_${docItem.id}`,
    name: docItem.name,
    accentColor: docItem.accentColor,
    flipX: docItem.flipX,
    locked: docItem.locked,
    visible: docItem.visible,
    adminOnly: true,
    cloudLayerId: docItem.id,
  };
}

export function sceneLayerToAdminInput(layer: SceneLayer): AdminLayerInput {
  return sanitizeAdminLayerPayload({
    name: layer.name,
    prefabId: layer.prefabId ?? 'watchtower',
    materialTheme: layer.materialTheme ?? 'default',
    accentColor: layer.accentColor,
    x: layer.x,
    y: layer.y,
    z: layer.z,
    rotationY: layer.rotationY,
    scale: layer.scale ?? 1,
    flipX: Boolean(layer.flipX),
    locked: Boolean(layer.locked),
    visible: layer.visible,
  });
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export async function fetchAdminLayers(isAdmin: boolean): Promise<AdminLayerDoc[]> {
  try {
    const colRef = collection(db, ADMIN_LAYERS_COLLECTION);
    const q = isAdmin
      ? query(colRef, limit(50))
      : query(colRef, where('visible', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const clean = sanitizeAdminLayerPayload({
        name: data.name as string,
        prefabId: data.prefabId as PrefabId,
        materialTheme: data.materialTheme as MaterialThemeId,
        accentColor: data.accentColor as string,
        x: data.x as number,
        y: data.y as number,
        z: data.z as number,
        rotationY: data.rotationY as LayerRotationY,
        scale: data.scale as number,
        flipX: Boolean(data.flipX),
        locked: Boolean(data.locked),
        visible: data.visible !== false,
      });
      return {
        ...clean,
        id: d.id,
        createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
        createdAt: (data.createdAt as Timestamp | undefined) ?? null,
        updatedAt: (data.updatedAt as Timestamp | undefined) ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMIN_LAYERS_COLLECTION);
  }
}

export async function createCloudAdminLayer(
  input: Partial<AdminLayerInput>,
  explicitId?: string
): Promise<AdminLayerDoc> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in as an Admin to create protected layers.');
  }
  const clean = sanitizeAdminLayerPayload(input);
  const id = explicitId && /^[a-zA-Z0-9_-]{1,64}$/.test(explicitId) ? explicitId : makeDocId('adm');
  const path = `${ADMIN_LAYERS_COLLECTION}/${id}`;
  try {
    await setDoc(doc(db, ADMIN_LAYERS_COLLECTION, id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...clean, id, createdBy: uid };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

const VALID_DOC_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
function assertValidDocId(id: string): void {
  if (!VALID_DOC_ID_RE.test(id)) {
    throw new Error('Invalid layer identifier.');
  }
}

export async function updateCloudAdminLayer(
  layerId: string,
  patch: Partial<AdminLayerInput>,
  current: AdminLayerDoc
): Promise<AdminLayerDoc> {
  if (!auth.currentUser?.uid) {
    throw new Error('Sign in as an Admin to update protected layers.');
  }
  assertValidDocId(layerId);
  const clean = sanitizeAdminLayerPayload({ ...current, ...patch });
  const path = `${ADMIN_LAYERS_COLLECTION}/${layerId}`;
  try {
    await updateDoc(doc(db, ADMIN_LAYERS_COLLECTION, layerId), {
      name: clean.name,
      prefabId: clean.prefabId,
      materialTheme: clean.materialTheme,
      accentColor: clean.accentColor,
      x: clean.x,
      y: clean.y,
      z: clean.z,
      rotationY: clean.rotationY,
      scale: clean.scale,
      flipX: clean.flipX,
      locked: clean.locked,
      visible: clean.visible,
      updatedAt: serverTimestamp(),
    });
    return { ...current, ...clean };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudAdminLayer(layerId: string): Promise<void> {
  if (!auth.currentUser?.uid) {
    throw new Error('Sign in as an Admin to delete protected layers.');
  }
  assertValidDocId(layerId);
  const path = `${ADMIN_LAYERS_COLLECTION}/${layerId}`;
  try {
    await deleteDoc(doc(db, ADMIN_LAYERS_COLLECTION, layerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
