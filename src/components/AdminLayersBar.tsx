import { useCallback, useEffect, useState } from 'react';
import {
  Cloud,
  Download,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { useAccess } from '../ui/AccessContext';
import {
  createCloudAdminLayer,
  deleteCloudAdminLayer,
  fetchAdminLayers,
  updateCloudAdminLayer,
  type AdminLayerDoc,
} from '../firebase/adminLayers';
import {
  MATERIAL_THEMES,
  PREFAB_BY_ID,
  PREFAB_LIBRARY,
  type MaterialThemeId,
  type PrefabId,
} from '../mc/prefabs';

interface AdminLayersBarProps {
  cloudLayers: AdminLayerDoc[];
  onCloudLayersChange: (next: AdminLayerDoc[]) => void;
  onLoadLayerIntoScene: (docItem: AdminLayerDoc) => void;
  loadedCloudIds: Set<string>;
}

export function AdminLayersBar({
  cloudLayers,
  onCloudLayersChange,
  onLoadLayerIntoScene,
  loadedCloudIds,
}: AdminLayersBarProps) {
  const { user, authReady, isAdmin, roleChecking, authError, signInWithGoogle, signOutUser } =
    useAuth();
  const { isDeveloper } = useAccess();

  const [loading, setLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [newName, setNewName] = useState('');
  const [newPrefabId, setNewPrefabId] = useState<PrefabId>('watchtower');
  const [newTheme, setNewTheme] = useState<MaterialThemeId>('default');
  const [newX, setNewX] = useState(0);
  const [newY, setNewY] = useState(5);
  const [newZ, setNewZ] = useState(0);
  const [newVisible, setNewVisible] = useState(true);

  const refreshLayers = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStatusError('You appear to be offline. Reconnect to load protected layers.');
      return;
    }
    setLoading(true);
    setStatusError(null);
    try {
      const docs = await fetchAdminLayers(isAdmin);
      onCloudLayersChange(docs);
    } catch {
      setStatusError('Could not load protected layers right now.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, onCloudLayersChange]);

  useEffect(() => {
    if (!authReady || roleChecking) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    void refreshLayers();
  }, [authReady, roleChecking, refreshLayers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || submitting) return;
    setSubmitting(true);
    setStatusError(null);
    try {
      const prefabDef = PREFAB_BY_ID[newPrefabId];
      const created = await createCloudAdminLayer({
        name: newName.trim() || `${prefabDef.shortName} (Admin)`,
        prefabId: newPrefabId,
        materialTheme: newTheme,
        accentColor: prefabDef.accentHex,
        x: newX,
        y: newY,
        z: newZ,
        rotationY: 0,
        scale: 1,
        flipX: false,
        locked: true,
        visible: newVisible,
      });
      onCloudLayersChange([created, ...cloudLayers]);
      onLoadLayerIntoScene(created);
      setNewName('');
      setFormOpen(false);
    } catch {
      setStatusError('Failed to save Admin layer. Verify Admin access and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVisible = async (docItem: AdminLayerDoc) => {
    if (!isAdmin) return;
    setBusyId(docItem.id);
    setStatusError(null);
    try {
      const updated = await updateCloudAdminLayer(
        docItem.id,
        { visible: !docItem.visible },
        docItem
      );
      onCloudLayersChange(cloudLayers.map((c) => (c.id === docItem.id ? updated : c)));
    } catch {
      setStatusError('Could not update layer visibility.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (docItem: AdminLayerDoc) => {
    if (!isAdmin) return;
    setBusyId(docItem.id);
    setStatusError(null);
    try {
      await deleteCloudAdminLayer(docItem.id);
      onCloudLayersChange(cloudLayers.filter((c) => c.id !== docItem.id));
    } catch {
      setStatusError('Could not delete Admin layer.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-label="Admin-only editable layers"
      className="p-4 space-y-3 bg-[#10161D]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-[#F1F5F8] flex items-center gap-1.5">
            {isAdmin ? (
              <ShieldCheck className="w-4 h-4 text-[#3FB984] shrink-0" aria-hidden="true" />
            ) : (
              <Shield className="w-4 h-4 text-[#E59A38] shrink-0" aria-hidden="true" />
            )}
            <span>Admin Layers</span>
          </h2>
          <p className="text-[11px] text-[#8FA2B5] mt-0.5 leading-snug">
            {isAdmin
              ? 'Signed in as Admin. You can create, edit, publish, and delete protected layers.'
              : user
              ? 'View-only mode. Only verified Admins can edit protected layers.'
              : 'Published layers are view-only. Sign in with an Admin account to edit.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshLayers()}
          disabled={loading}
          aria-label="Refresh protected layers"
          title="Refresh"
          className="p-1.5 rounded-md border border-[#232E38] bg-[#0E1318] text-[#8FA2B5] hover:text-white hover:border-[#3A4A5A] disabled:opacity-40 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {/* Auth Controls (cloud sync button visible only after Developer Key unlock) */}
      <div className="flex items-center justify-between gap-2 p-2 rounded-lg border border-[#232E38] bg-[#0B0F13]">
        {!user ? (
          <>
            <span className="text-[11px] text-[#97A8B8] truncate">
              {isDeveloper ? 'Link owner account to sync cloud layers' : 'Protected layers are view-only'}
            </span>
            {isDeveloper && (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#141008] bg-[#E59A38] rounded-md hover:bg-[#F2AD4E] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                Sync Cloud
              </button>
            )}
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-[#F1F5F8] truncate">
                {user.displayName || 'Signed in'}
              </div>
              <div className="text-[10px] font-mono text-[#7D8F9F] flex items-center gap-1.5">
                {roleChecking ? (
                  'Checking access…'
                ) : isAdmin ? (
                  <span className="text-[#3FB984]">Admin access verified</span>
                ) : (
                  <span className="text-[#E59A38]">View only</span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-[#C8D4E0] bg-[#161E26] border border-[#2A3743] rounded-md hover:text-white cursor-pointer shrink-0 whitespace-nowrap"
            >
              <LogOut className="w-3 h-3" aria-hidden="true" />
              Sign Out
            </button>
          </>
        )}
      </div>

      {(authError || statusError) && (
        <p role="alert" className="text-[11px] text-[#F08C8C] leading-snug">
          {authError || statusError}
        </p>
      )}

      {/* Admin Creation Form */}
      {isAdmin && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F2AD4E] bg-[#E59A38]/12 border border-[#E59A38]/40 rounded-md hover:bg-[#E59A38]/20 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            {formOpen ? 'Cancel New Admin Layer' : 'New Admin Layer'}
          </button>

          {formOpen && (
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="p-3 rounded-lg border border-[#2A3846] bg-[#0B0F13] space-y-2.5"
            >
              <div>
                <label
                  htmlFor="admin-layer-name"
                  className="block text-[11px] text-[#97A8B8] mb-1"
                >
                  Layer name
                </label>
                <input
                  id="admin-layer-name"
                  type="text"
                  maxLength={48}
                  placeholder="e.g. Spawn Watchtower"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#12181E] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:border-[#E59A38]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="admin-layer-prefab"
                    className="block text-[11px] text-[#97A8B8] mb-1"
                  >
                    Structure
                  </label>
                  <select
                    id="admin-layer-prefab"
                    value={newPrefabId}
                    onChange={(e) => setNewPrefabId(e.target.value as PrefabId)}
                    className="w-full px-2 py-1.5 text-xs bg-[#12181E] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:border-[#E59A38]"
                  >
                    {PREFAB_LIBRARY.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="admin-layer-theme"
                    className="block text-[11px] text-[#97A8B8] mb-1"
                  >
                    Theme
                  </label>
                  <select
                    id="admin-layer-theme"
                    value={newTheme}
                    onChange={(e) => setNewTheme(e.target.value as MaterialThemeId)}
                    className="w-full px-2 py-1.5 text-xs bg-[#12181E] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:border-[#E59A38]"
                  >
                    {MATERIAL_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['X', newX, setNewX, -160, 160],
                    ['Y', newY, setNewY, 0, 120],
                    ['Z', newZ, setNewZ, -160, 160],
                  ] as const
                ).map(([label, val, setter, min, max]) => (
                  <div key={label}>
                    <label
                      htmlFor={`admin-layer-${label}`}
                      className="block text-[10px] font-mono text-[#8FA2B5] mb-0.5"
                    >
                      {label}
                    </label>
                    <input
                      id={`admin-layer-${label}`}
                      type="number"
                      min={min}
                      max={max}
                      value={val}
                      onChange={(e) => setter(Number(e.target.value))}
                      className="w-full px-2 py-1 text-xs font-mono bg-[#12181E] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:border-[#E59A38]"
                    />
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2 text-[11px] text-[#C8D4E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newVisible}
                  onChange={(e) => setNewVisible(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#E59A38] rounded"
                />
                <span>Visible to all users (view-only)</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#141008] bg-[#E59A38] rounded-md hover:bg-[#F2AD4E] disabled:opacity-45 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                {submitting ? 'Publishing…' : 'Publish Admin Layer'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Published Cloud Admin Layers List */}
      <div className="space-y-1.5">
        {cloudLayers.length === 0 ? (
          <p className="text-[11px] text-[#7D8F9F] py-1">
            {loading
              ? 'Loading cloud layers…'
              : isAdmin
              ? 'No cloud admin layers published yet.'
              : 'No published admin layers yet.'}
          </p>
        ) : (
          cloudLayers.map((docItem) => {
            const isLoaded = loadedCloudIds.has(docItem.id);
            const prefabDef = PREFAB_BY_ID[docItem.prefabId];
            return (
              <div
                key={docItem.id}
                className="flex items-center justify-between gap-2 p-2 rounded-md border border-[#232E38] bg-[#0B0F13]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-sm shrink-0"
                      style={{ backgroundColor: docItem.accentColor }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-[#F1F5F8] truncate">
                      {docItem.name}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-[#7D8F9F] tabular-nums mt-0.5 truncate">
                    {prefabDef?.shortName ?? docItem.prefabId} · ({docItem.x}, {docItem.y},{' '}
                    {docItem.z}){!docItem.visible ? ' · Hidden' : ''}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadLayerIntoScene(docItem)}
                    title={isLoaded ? 'Reload layer from cloud' : 'Load into 3D scene'}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#F2AD4E] bg-[#161E26] border border-[#2A3743] rounded hover:bg-[#E59A38]/18 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3 h-3" aria-hidden="true" />
                    {isLoaded ? 'Sync' : 'Load'}
                  </button>

                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === docItem.id}
                        onClick={() => void handleToggleVisible(docItem)}
                        aria-label={docItem.visible ? `Hide ${docItem.name}` : `Publish ${docItem.name}`}
                        title={docItem.visible ? 'Hide from users' : 'Show to users'}
                        className="p-1 text-[#8FA2B5] hover:text-white disabled:opacity-35 rounded cursor-pointer"
                      >
                        {docItem.visible ? (
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === docItem.id}
                        onClick={() => void handleDelete(docItem)}
                        aria-label={`Delete ${docItem.name} from cloud`}
                        title="Delete cloud layer"
                        className="p-1 text-[#8FA2B5] hover:text-[#F08C8C] disabled:opacity-35 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
