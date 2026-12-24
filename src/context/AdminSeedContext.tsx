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
import { createPortal } from 'react-dom';
import { doc, getDoc } from 'firebase/firestore';
import { AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react';
import { auth, db, getFriendlyErrorMessage } from '../firebase';
import {
  deleteAllStoresAndProducts,
  deleteAllTaggedSeeds,
  isTaggedSeed,
  seedSampleMarketplace,
  subscribeAllProductsAdmin,
  subscribeAllStoresAdmin,
} from '../services/db';
import type { Product, Store } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

export type CleanupMode = 'tagged' | 'all';

interface AdminSeedContextValue {
  taggedSeedProductCount: number;
  taggedSeedStoreCount: number;
  taggedSeedTotal: number;
  totalProductCount: number;
  totalStoreCount: number;
  totalCatalogCount: number;
  seeding: boolean;
  deleting: boolean;
  seedMarketplace: () => Promise<void>;
  openCleanupModal: (preferredMode?: CleanupMode) => void;
}

const AdminSeedContext = createContext<AdminSeedContextValue | undefined>(undefined);

export function AdminSeedProvider({ children }: { children: ReactNode }) {
  const { user, profile, userRole, isUserAdmin } = useAuth();
  const { showToast } = useToast();
  const canRunAdmin = isUserAdmin && userRole === 'admin';

  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<CleanupMode>('tagged');

  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  // Live Firestore subscriptions strictly for verified admins
  useEffect(() => {
    if (!isUserAdmin || !user) {
      setProducts([]);
      setStores([]);
      return;
    }

    const onError = (error: unknown) => {
      console.error('Admin seed listener error:', error);
    };

    const unsubProducts = subscribeAllProductsAdmin((data) => setProducts(data), onError);
    const unsubStores = subscribeAllStoresAdmin((data) => setStores(data), onError);

    return () => {
      unsubProducts();
      unsubStores();
    };
  }, [isUserAdmin, user]);

  const counts = useMemo(() => {
    const taggedProducts = products.filter((p) => isTaggedSeed(p)).length;
    const taggedStores = stores.filter((s) => isTaggedSeed(s)).length;
    return {
      taggedSeedProductCount: taggedProducts,
      taggedSeedStoreCount: taggedStores,
      taggedSeedTotal: taggedProducts + taggedStores,
      totalProductCount: products.length,
      totalStoreCount: stores.length,
      totalCatalogCount: products.length + stores.length,
    };
  }, [products, stores]);

  // Default focus on Cancel & Escape/Tab trap whenever the confirmation popup opens
  useEffect(() => {
    if (!modalOpen) return;
    const raf = window.requestAnimationFrame(() => {
      cancelBtnRef.current?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) {
        e.preventDefault();
        setModalOpen(false);
        return;
      }
      if (e.key === 'Tab') {
        const cancelEl = cancelBtnRef.current;
        const confirmEl = confirmBtnRef.current;
        if (!cancelEl || !confirmEl) return;
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === cancelEl || active !== confirmEl) {
            e.preventDefault();
            confirmEl.focus();
          }
        } else if (active === confirmEl || active !== cancelEl) {
          e.preventDefault();
          cancelEl.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen, deleting]);

  const logRoleMismatch = useCallback(
    async (actionLabel: string, err: unknown) => {
      const activeUid = auth?.currentUser?.uid ?? null;
      let firestoreRole: unknown = null;
      if (activeUid && db) {
        try {
          const snap = await getDoc(doc(db, 'users', activeUid));
          firestoreRole = snap.exists()
            ? (snap.data() as { role?: unknown }).role ?? '(missing role field)'
            : '(no users/{uid} doc)';
        } catch (readErr) {
          firestoreRole = `(read failed: ${readErr instanceof Error ? readErr.message : String(readErr)})`;
        }
      }
      console.error(`[Admin Action Failed: ${actionLabel}]`, {
        'auth.currentUser?.uid': activeUid,
        'auth.currentUser?.email': auth?.currentUser?.email ?? null,
        'reactState.userRole': userRole,
        'reactState.isUserAdmin': isUserAdmin,
        'reactState.profileRole': profile?.role ?? null,
        'firestore users/{uid}.role': firestoreRole,
        rawError: err,
      });
    },
    [userRole, isUserAdmin, profile?.role]
  );

  const seedMarketplace = useCallback(async () => {
    if (!canRunAdmin || !user) {
      showToast('Sign in as a verified admin to seed products.', 'error');
      return;
    }
    setSeeding(true);
    try {
      const result = await seedSampleMarketplace({
        uid: user.uid,
        name: profile?.name || user.displayName || 'Vara Admin',
        email: user.email || '',
      });
      showToast(
        `Seeded ${result.stores} stores, ${result.products} products (all tagged SEED), and ${result.orders} sample orders.`,
        'success'
      );
    } catch (error) {
      void logRoleMismatch('Seed Products', error);
      showToast(getFriendlyErrorMessage(error, 'Failed to seed sample data.'), 'error');
    } finally {
      setSeeding(false);
    }
  }, [canRunAdmin, user, profile, showToast, logRoleMismatch]);

  const openCleanupModal = useCallback(
    (preferredMode?: CleanupMode) => {
      if (!canRunAdmin || !user) {
        showToast('Sign in as a verified admin to delete seed data.', 'error');
        return;
      }
      if (preferredMode) {
        setMode(preferredMode);
      } else if (counts.taggedSeedTotal > 0) {
        setMode('tagged');
      } else {
        setMode('all');
      }
      setModalOpen(true);
    },
    [canRunAdmin, user, counts.taggedSeedTotal, showToast]
  );

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      if (mode === 'tagged') {
        const deleted = await deleteAllTaggedSeeds();
        setModalOpen(false);
        showToast(
          deleted.products + deleted.stores === 0
            ? 'No tagged seed stores or products found.'
            : `Deleted ${deleted.products} seeded ${deleted.products === 1 ? 'product' : 'products'} and ${deleted.stores} seeded ${deleted.stores === 1 ? 'store' : 'stores'}.`,
          'success'
        );
      } else {
        const deleted = await deleteAllStoresAndProducts();
        setModalOpen(false);
        showToast(
          deleted.products + deleted.stores === 0
            ? 'Marketplace is already empty (0 products, 0 stores).'
            : `Cleared all ${deleted.products} ${deleted.products === 1 ? 'product' : 'products'} and ${deleted.stores} ${deleted.stores === 1 ? 'store' : 'stores'} from Firestore.`,
          'success'
        );
      }
    } catch (error) {
      void logRoleMismatch('Delete Seeds / Clear ALL', error);
      showToast(getFriendlyErrorMessage(error, 'Failed to delete data from Firestore.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const selectedCount =
    mode === 'tagged' ? counts.taggedSeedTotal : counts.totalCatalogCount;
  const selectedProductsCount =
    mode === 'tagged' ? counts.taggedSeedProductCount : counts.totalProductCount;
  const selectedStoresCount =
    mode === 'tagged' ? counts.taggedSeedStoreCount : counts.totalStoreCount;

  const modal =
    modalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4"
            onClick={() => {
              if (!deleting) setModalOpen(false);
            }}
            role="presentation"
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="seed-cleanup-title"
              aria-describedby="seed-cleanup-desc"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white text-[#0D0D0D] border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#0D0D0D] rounded-xl p-5 animate-vara-fade"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="seed-cleanup-title"
                    className="text-base font-extrabold text-[#0D0D0D] leading-snug"
                  >
                    Are you sure?
                  </h3>
                  <p id="seed-cleanup-desc" className="mt-1 text-xs sm:text-sm text-[#525252]">
                    Choose what to delete from Firestore. This updates live across all devices and
                    cannot be undone.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Cleanup option">
                {/* Option A: Tagged seeds only */}
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'tagged'}
                  onClick={() => setMode('tagged')}
                  className={`w-full text-left p-3 rounded-lg border-[1.5px] transition-all cursor-pointer ${
                    mode === 'tagged'
                      ? 'border-red-600 bg-red-50 ring-1 ring-red-500'
                      : 'border-[#0D0D0D]/20 bg-[#F7F5F0] hover:border-[#0D0D0D]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-[#0D0D0D]">
                      Option A — Delete tagged seeds only
                    </span>
                    {mode === 'tagged' && (
                      <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#525252] tabular-nums">
                    Removes items tagged <code>isSeed: true</code> or <code>tag: &quot;seed&quot;</code>
                    :{' '}
                    <strong className="text-[#0D0D0D]">
                      {counts.taggedSeedProductCount}{' '}
                      {counts.taggedSeedProductCount === 1 ? 'product' : 'products'},{' '}
                      {counts.taggedSeedStoreCount}{' '}
                      {counts.taggedSeedStoreCount === 1 ? 'store' : 'stores'}
                    </strong>
                    . Real vendor listings stay safe.
                  </p>
                </button>

                {/* Option B: Legacy cleanup / Reset all current stores & products */}
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'all'}
                  onClick={() => setMode('all')}
                  className={`w-full text-left p-3 rounded-lg border-[1.5px] transition-all cursor-pointer ${
                    mode === 'all'
                      ? 'border-red-600 bg-red-50 ring-1 ring-red-500'
                      : 'border-[#0D0D0D]/20 bg-[#F7F5F0] hover:border-[#0D0D0D]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-[#0D0D0D]">
                      Option B — Clear ALL current stores &amp; products
                    </span>
                    {mode === 'all' && (
                      <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#525252] tabular-nums">
                    One-time legacy cleanup for untagged test data. Deletes{' '}
                    <strong className="text-[#0D0D0D]">
                      {counts.totalProductCount}{' '}
                      {counts.totalProductCount === 1 ? 'product' : 'products'},{' '}
                      {counts.totalStoreCount}{' '}
                      {counts.totalStoreCount === 1 ? 'store' : 'stores'}
                    </strong>{' '}
                    so you start fresh at 0.
                  </p>
                </button>
              </div>

              <div className="mt-4 px-3 py-2 rounded-lg bg-[#0D0D0D] text-white text-xs font-bold tabular-nums flex items-center gap-2">
                <Trash2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span>
                  Will permanently delete: {selectedProductsCount}{' '}
                  {selectedProductsCount === 1 ? 'product' : 'products'} &amp; {selectedStoresCount}{' '}
                  {selectedStoresCount === 1 ? 'store' : 'stores'}
                </span>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  ref={cancelBtnRef}
                  type="button"
                  disabled={deleting}
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#F7F5F0] disabled:opacity-50 transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                >
                  Cancel
                </button>
                <button
                  ref={confirmBtnRef}
                  type="button"
                  disabled={deleting || selectedCount === 0}
                  onClick={() => void handleConfirmDelete()}
                  className="min-h-[44px] px-4 py-2 text-sm font-extrabold text-white bg-red-600 border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-red-700 disabled:opacity-45 disabled:cursor-not-allowed transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                >
                  {deleting ? 'Deleting...' : 'Yes, delete all'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <AdminSeedContext.Provider
      value={{
        ...counts,
        seeding,
        deleting,
        seedMarketplace,
        openCleanupModal,
      }}
    >
      {children}
      {modal}
    </AdminSeedContext.Provider>
  );
}

export function useAdminSeed() {
  const ctx = useContext(AdminSeedContext);
  if (!ctx) throw new Error('useAdminSeed must be used within AdminSeedProvider');
  return ctx;
}
