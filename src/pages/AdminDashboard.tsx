import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  Layers,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store as StoreIcon,
  Timer,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useAdminSeed } from '../context/AdminSeedContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ADMIN_EMAIL, getFriendlyErrorMessage } from '../firebase';
import {
  deleteProduct,
  deleteStoreAdmin,
  forceReleaseOrderAdmin,
  getEffectiveStoreStatus,
  isTaggedSeed,
  listAllOrdersAdmin,
  listAllStoresAdmin,
  listAllUsersAdmin,
  listProducts,
  normalizeRole,
  resolveOrderDisputeAdmin,
  setStoreVerificationStatusAdmin,
  subscribeAllOrdersAdmin,
  subscribeAllProductsAdmin,
  subscribeAllStoresAdmin,
  subscribeAllUsersAdmin,
  updateStoreStatusAdmin,
  updateUserRoleAdmin,
} from '../services/db';
import type {
  Order,
  OrderStatus,
  Product,
  Store,
  StoreStatus,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../types';
import {
  formatRemainingTime,
  getEffectiveVerificationStatus,
  isInspectionWindowExpired,
} from '../utils/escrow';
import { formatNaira, formatOrderDate } from '../utils/format';

type Tab = 'stores' | 'products' | 'users' | 'orders' | 'disputes';
type OrderFilter = 'all' | OrderStatus;
type RoleFilter = 'all' | UserRole;

type PendingAdminAction =
  | { type: 'delete-product'; product: Product }
  | { type: 'delete-store'; store: Store }
  | { type: 'change-role'; user: UserProfile; nextRole: UserRole }
  | { type: 'resolve-dispute'; order: Order; resolution: 'release' | 'refund'; note: string }
  | { type: 'force-release'; order: Order }
  | null;

export function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const {
    taggedSeedTotal,
    totalProductCount,
    totalStoreCount,
    totalCatalogCount,
    seeding,
    deleting,
    seedMarketplace,
    openCleanupModal,
  } = useAdminSeed();
  const { showToast } = useToast();
  const location = useLocation();
  const navTab = (location.state as { tab?: Tab } | null)?.tab;

  const [tab, setTab] = useState<Tab>(navTab || 'stores');
  useEffect(() => {
    if (navTab) setTab(navTab);
  }, [navTab]);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [productSearch, setProductSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAdminAction>(null);
  const [actionInFlight, setActionInFlight] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);

  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  // Live Firestore subscriptions
  useEffect(() => {
    let loadedCount = 0;
    const markReady = () => {
      loadedCount += 1;
      if (loadedCount >= 3) setLoading(false);
    };

    const onSubError = (error: unknown) => {
      const msg = getFriendlyErrorMessage(error, 'Live admin sync error.');
      setSubError(msg);
      showToast(msg, 'error');
      setLoading(false);
    };

    const unsubUsers = subscribeAllUsersAdmin((data) => {
      setUsers(data);
      setSubError(null);
      markReady();
    }, onSubError);

    const unsubStores = subscribeAllStoresAdmin((data) => {
      setStores(data);
      setSubError(null);
      markReady();
    }, onSubError);

    const unsubProducts = subscribeAllProductsAdmin((data) => {
      setProducts(data);
      setSubError(null);
      markReady();
    }, onSubError);

    const unsubOrders = subscribeAllOrdersAdmin((data) => {
      setOrders(data);
      setSubError(null);
      markReady();
    }, onSubError);

    return () => {
      unsubUsers();
      unsubStores();
      unsubProducts();
      unsubOrders();
    };
  }, [showToast]);

  // Default focus on Cancel & Escape/Tab trap whenever the confirmation popup opens
  useEffect(() => {
    if (!pendingAction) return;
    const raf = window.requestAnimationFrame(() => {
      cancelBtnRef.current?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !actionInFlight) {
        e.preventDefault();
        setPendingAction(null);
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
  }, [pendingAction, actionInFlight]);

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const [u, s, p, o] = await Promise.all([
        listAllUsersAdmin(),
        listAllStoresAdmin(),
        listProducts(250),
        listAllOrdersAdmin(),
      ]);
      setUsers(u);
      setStores(s);
      setProducts(p);
      setOrders(o);
      setSubError(null);
      showToast('Synced live data from Firestore.', 'success');
    } catch (error) {
      const msg = getFriendlyErrorMessage(error, 'Failed to sync data.');
      setSubError(msg);
      showToast(msg, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const stats = useMemo(() => {
    const pendingApprovals = stores.filter((s) => getEffectiveStoreStatus(s) === 'pending').length;
    const pendingVerify = stores.filter(
      (s) => getEffectiveVerificationStatus(s) === 'pending'
    ).length;
    const activeListings = products.filter((p) => p.isAvailable && p.stock > 0).length;
    const openDisputes = orders.filter((o) => o.status === 'disputed').length;
    const gmv = orders
      .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    return {
      totalUsers: users.length,
      totalStores: stores.length,
      pendingApprovals,
      pendingVerify,
      activeListings,
      openDisputes,
      totalOrders: orders.length,
      gmv,
    };
  }, [users, stores, products, orders]);

  const disputedOrders = useMemo(
    () => orders.filter((o) => o.status === 'disputed'),
    [orders]
  );

  const roleCounts = useMemo(() => {
    let buyers = 0;
    let vendors = 0;
    let admins = 0;
    for (const u of users) {
      const r = normalizeRole(u.role);
      const effectiveRole: UserRole = u.email.toLowerCase() === ADMIN_EMAIL ? 'admin' : r;
      if (effectiveRole === 'admin') admins += 1;
      else if (effectiveRole === 'vendor') vendors += 1;
      else buyers += 1;
    }
    return { all: users.length, buyer: buyers, vendor: vendors, admin: admins };
  }, [users]);

  const displayedStores = useMemo(() => {
    if (!pendingOnly) return stores;
    return stores.filter((s) => getEffectiveStoreStatus(s) === 'pending');
  }, [stores, pendingOnly]);

  const seedProductsCount = useMemo(
    () => products.filter((p) => isTaggedSeed(p)).length,
    [products]
  );

  const displayedProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.storeName || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (isTaggedSeed(p) && (q === 'seed' || q === 'example' || 'seed example'.includes(q)))
    );
  }, [products, productSearch]);

  const displayedUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const effectiveRole: UserRole =
        u.email.toLowerCase() === ADMIN_EMAIL ? 'admin' : normalizeRole(u.role);
      if (roleFilter !== 'all' && effectiveRole !== roleFilter) return false;
      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        effectiveRole.includes(q)
      );
    });
  }, [users, userSearch, roleFilter]);

  const displayedOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const handleStoreStatus = async (store: Store, status: StoreStatus) => {
    setBusyId(store.id);
    try {
      await updateStoreStatusAdmin(store.id, status);
      showToast(`${store.name} marked as ${status}.`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to update store status.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerificationChange = async (store: Store, nextStatus: VerificationStatus) => {
    const current = getEffectiveVerificationStatus(store);
    if (nextStatus === current) return;
    setBusyId(store.id);
    try {
      await setStoreVerificationStatusAdmin(store.id, store.ownerId, store.name, nextStatus);
      showToast(`${store.name} verification set to ${nextStatus}.`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to update verification status.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const executeRoleChange = async (targetUser: UserProfile, nextRole: UserRole) => {
    if (targetUser.email.toLowerCase() === ADMIN_EMAIL) {
      showToast('The primary admin account role cannot be modified.', 'info');
      return;
    }
    if (currentUser?.uid && targetUser.uid === currentUser.uid && nextRole !== 'admin') {
      showToast('You cannot demote your own admin account.', 'error');
      return;
    }
    setBusyId(targetUser.uid);
    try {
      await updateUserRoleAdmin(targetUser.uid, nextRole, targetUser.storeId);
      showToast(`Updated @${targetUser.username || targetUser.email} to ${nextRole}.`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to update user role.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleSelect = (targetUser: UserProfile, rawNextRole: string) => {
    const nextRole = normalizeRole(rawNextRole);
    const currentRole = normalizeRole(targetUser.role);
    if (nextRole === currentRole) return;

    if (targetUser.email.toLowerCase() === ADMIN_EMAIL) {
      showToast('The primary admin account role cannot be modified.', 'info');
      return;
    }
    if (currentUser?.uid && targetUser.uid === currentUser.uid) {
      showToast('You cannot change your own admin role.', 'error');
      return;
    }

    // Require explicit "Are you sure?" modal for promoting to or demoting from admin
    if (nextRole === 'admin' || currentRole === 'admin') {
      setPendingAction({ type: 'change-role', user: targetUser, nextRole });
      return;
    }

    void executeRoleChange(targetUser, nextRole);
  };

  const handleConfirmPendingAction = async () => {
    if (!pendingAction) return;
    setActionInFlight(true);
    try {
      if (pendingAction.type === 'delete-product') {
        await deleteProduct(pendingAction.product.id);
        showToast(`Deleted "${pendingAction.product.name}" from marketplace.`, 'success');
      } else if (pendingAction.type === 'delete-store') {
        await deleteStoreAdmin(pendingAction.store.id);
        showToast(`Deleted seller "${pendingAction.store.name}".`, 'success');
      } else if (pendingAction.type === 'change-role') {
        await executeRoleChange(pendingAction.user, pendingAction.nextRole);
      } else if (pendingAction.type === 'resolve-dispute') {
        await resolveOrderDisputeAdmin(
          pendingAction.order,
          pendingAction.resolution,
          pendingAction.note
        );
        setDisputeNotes((prev) => ({ ...prev, [pendingAction.order.id]: '' }));
        showToast(
          pendingAction.resolution === 'release'
            ? 'Dispute resolved — funds released to seller.'
            : 'Dispute resolved — order refunded to buyer.',
          'success'
        );
      } else if (pendingAction.type === 'force-release') {
        await forceReleaseOrderAdmin(pendingAction.order);
        showToast('Escrow funds force-released to seller.', 'success');
      }
      setPendingAction(null);
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Action failed. Please try again.'), 'error');
    } finally {
      setActionInFlight(false);
    }
  };

  const confirmationModal =
    pendingAction && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/65 flex items-center justify-center p-4"
            onClick={() => {
              if (!actionInFlight) setPendingAction(null);
            }}
            role="presentation"
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="admin-confirm-title"
              aria-describedby="admin-confirm-desc"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white text-[#0D0D0D] border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#0D0D0D] rounded-xl p-5 animate-vara-fade"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                    pendingAction.type === 'change-role'
                      ? 'bg-amber-50 border-amber-300 text-amber-700'
                      : 'bg-red-50 border-red-200 text-red-600'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="admin-confirm-title"
                    className="text-base font-extrabold text-[#0D0D0D] leading-snug"
                  >
                    Are you sure?
                  </h3>
                  <p id="admin-confirm-desc" className="mt-1 text-xs sm:text-sm text-[#525252]">
                    {pendingAction.type === 'delete-product' ? (
                      <>
                        Do you want to delete{' '}
                        <strong className="text-[#0D0D0D]">{pendingAction.product.name}</strong>{' '}
                        from the live marketplace? This removes it immediately on all devices.
                      </>
                    ) : pendingAction.type === 'delete-store' ? (
                      <>
                        Do you want to delete seller{' '}
                        <strong className="text-[#0D0D0D]">{pendingAction.store.name}</strong>? This
                        action cannot be undone.
                      </>
                    ) : pendingAction.type === 'resolve-dispute' ? (
                      <>
                        Resolve dispute on{' '}
                        <strong className="text-[#0D0D0D]">
                          #{pendingAction.order.id.slice(-8).toUpperCase()}
                        </strong>{' '}
                        by{' '}
                        <strong className="text-[#0D0D0D]">
                          {pendingAction.resolution === 'release'
                            ? 'releasing escrow funds to the seller'
                            : 'refunding the buyer'}
                        </strong>
                        ? Both parties will be notified immediately.
                      </>
                    ) : pendingAction.type === 'force-release' ? (
                      <>
                        Force-release{' '}
                        <strong className="text-[#0D0D0D] tabular-nums">
                          {formatNaira(pendingAction.order.totalAmount)}
                        </strong>{' '}
                        for order{' '}
                        <strong className="text-[#0D0D0D]">
                          #{pendingAction.order.id.slice(-8).toUpperCase()}
                        </strong>{' '}
                        to the seller?
                      </>
                    ) : (
                      <>
                        Change{' '}
                        <strong className="text-[#0D0D0D]">
                          {pendingAction.user.username
                            ? `@${pendingAction.user.username}`
                            : pendingAction.user.email}
                        </strong>{' '}
                        from{' '}
                        <strong className="text-[#0D0D0D] uppercase">
                          {normalizeRole(pendingAction.user.role)}
                        </strong>{' '}
                        to{' '}
                        <strong className="text-[#0D0D0D] uppercase">
                          {pendingAction.nextRole}
                        </strong>
                        ?
                      </>
                    )}
                  </p>
                </div>
              </div>

              {pendingAction.type === 'delete-product' && (
                <div className="mt-4 p-2.5 bg-[#F7F5F0] border border-[#0D0D0D]/15 rounded-lg flex items-center gap-3">
                  <SafeImage
                    src={pendingAction.product.imageUrl}
                    alt={pendingAction.product.name}
                    className="w-12 h-12 rounded-md object-cover border border-[#0D0D0D]/25 bg-[#EAE6DC] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-[#0D0D0D] truncate">
                      {pendingAction.product.name}
                    </p>
                    <p className="text-xs text-[#525252] tabular-nums">
                      {formatNaira(pendingAction.product.price)} · {pendingAction.product.storeName}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  ref={cancelBtnRef}
                  type="button"
                  disabled={actionInFlight}
                  onClick={() => setPendingAction(null)}
                  className="min-h-[44px] px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#F7F5F0] disabled:opacity-50 transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                >
                  Cancel
                </button>
                <button
                  ref={confirmBtnRef}
                  type="button"
                  disabled={actionInFlight}
                  onClick={() => void handleConfirmPendingAction()}
                  className={`min-h-[44px] px-4 py-2 text-sm font-extrabold text-white border-[1.5px] border-[#0D0D0D] rounded-lg disabled:opacity-60 transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D] ${
                    pendingAction.type === 'change-role'
                      ? 'bg-[#0D0D0D] hover:bg-[#262626]'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {actionInFlight
                    ? 'Working...'
                    : pendingAction.type === 'change-role'
                      ? 'Yes, update role'
                      : pendingAction.type === 'resolve-dispute'
                        ? pendingAction.resolution === 'release'
                          ? 'Yes, release funds'
                          : 'Yes, refund buyer'
                        : pendingAction.type === 'force-release'
                          ? 'Yes, release funds'
                          : 'Yes, delete'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#0A0A0A] text-[#F7F5F0] pb-28 md:pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/15">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#C8FF00] text-[#0A0A0A] text-[11px] font-extrabold rounded-md">
              <ShieldCheck className="w-3.5 h-3.5 stroke-[2.4]" />
              <span>Admin Console</span>
            </div>
            <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#F7F5F0]">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#A3A3A3]">
              Live Firestore oversight for sellers, listings, users, roles, and marketplace orders.
            </p>
          </div>

          {/* Quick Actions Bar (always clickable above any holiday canvas) */}
          <div className="relative z-10 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTab('stores');
                setPendingOnly((v) => !v);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-lg border-[1.5px] transition-colors cursor-pointer tabular-nums ${
                pendingOnly
                  ? 'bg-[#C8FF00] text-[#0A0A0A] border-[#C8FF00]'
                  : 'bg-transparent text-[#F7F5F0] border-white/30 hover:border-[#C8FF00]'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Pending Approvals ({stats.pendingApprovals})</span>
            </button>

            <button
              type="button"
              onClick={() => void seedMarketplace()}
              disabled={seeding || deleting || actionInFlight}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-extrabold text-[#0A0A0A] bg-[#C8FF00] border-[1.5px] border-[#C8FF00] rounded-lg hover:bg-[#B9EE00] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'Seeding...' : 'Seed Products'}</span>
            </button>

            <button
              type="button"
              onClick={() => openCleanupModal(taggedSeedTotal > 0 ? 'tagged' : 'all')}
              disabled={(taggedSeedTotal === 0 && totalCatalogCount === 0) || seeding || deleting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-extrabold text-red-400 bg-transparent border-[1.5px] border-red-500 rounded-lg hover:bg-red-600 hover:text-white disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-red-400 disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete all seeds ({taggedSeedTotal})</span>
            </button>

            <button
              type="button"
              onClick={() => openCleanupModal('all')}
              disabled={totalCatalogCount === 0 || seeding || deleting}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-bold text-red-300 bg-red-950/40 border border-red-400/50 rounded-lg hover:bg-red-600 hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
            >
              <Trash2 className="w-4 h-4" />
              <span>
                Clear ALL ({totalProductCount}P, {totalStoreCount}S)
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleManualSync()}
              disabled={syncing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-[#0A0A0A] bg-[#F7F5F0] border-[1.5px] border-[#F7F5F0] rounded-lg hover:bg-[#C8FF00] hover:border-[#C8FF00] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing...' : 'Sync Live Data'}</span>
            </button>
          </div>
        </div>

        {subError && (
          <div className="mt-5 px-4 py-3 bg-rose-950/70 border border-rose-500/60 rounded-xl flex items-center justify-between gap-3 text-sm text-rose-100">
            <span>{subError}</span>
            <button
              type="button"
              onClick={() => void handleManualSync()}
              className="px-3 py-1.5 text-xs font-bold bg-rose-600 text-white rounded-md hover:bg-rose-500 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Top Stats Row */}
        <section className="mt-7 grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="p-5 bg-[#141414] border border-white/15 rounded-xl">
            <div className="flex items-center justify-between text-[#A3A3A3]">
              <span className="text-xs font-bold">Total Users</span>
              <Users className="w-4 h-4" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[#F7F5F0] tabular-nums">
              {stats.totalUsers}
            </p>
          </div>

          <div className="p-5 bg-[#141414] border border-white/15 rounded-xl">
            <div className="flex items-center justify-between text-[#A3A3A3]">
              <span className="text-xs font-bold">Sellers & Stores</span>
              <StoreIcon className="w-4 h-4" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[#F7F5F0] tabular-nums">
              {stats.totalStores}
            </p>
          </div>

          <div className="p-5 bg-[#141414] border border-[#C8FF00]/45 rounded-xl">
            <div className="flex items-center justify-between text-[#C8FF00]">
              <span className="text-xs font-bold">Pending Approvals</span>
              <Clock className="w-4 h-4" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[#C8FF00] tabular-nums">
              {stats.pendingApprovals}
            </p>
          </div>

          <div className="p-5 bg-[#141414] border border-white/15 rounded-xl">
            <div className="flex items-center justify-between text-[#A3A3A3]">
              <span className="text-xs font-bold">Active Listings</span>
              <Layers className="w-4 h-4" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[#F7F5F0] tabular-nums">
              {stats.activeListings}
            </p>
          </div>

          <div className="col-span-2 lg:col-span-1 p-5 bg-[#F7F5F0] text-[#0A0A0A] border border-[#F7F5F0] rounded-xl">
            <div className="flex items-center justify-between text-[#525252]">
              <span className="text-xs font-bold">Orders / GMV</span>
              <ShoppingBag className="w-4 h-4 text-[#0A0A0A]" />
            </div>
            <p className="mt-2.5 text-2xl font-extrabold text-[#0A0A0A] tabular-nums leading-tight">
              {formatNaira(stats.gmv)}
            </p>
            <p className="mt-0.5 text-xs font-bold text-[#525252] tabular-nums">
              {stats.totalOrders} total orders
            </p>
          </div>
        </section>

        {/* Tab Bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist">
            {(
              [
                { id: 'stores', label: `Stores & Verification (${stores.length})` },
                { id: 'products', label: `Listings (${products.length})` },
                { id: 'users', label: `Users (${users.length})` },
                { id: 'orders', label: `Orders (${orders.length})` },
                { id: 'disputes', label: `Disputes (${stats.openDisputes})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg border-[1.5px] whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                  tab === item.id
                    ? 'bg-[#C8FF00] text-[#0A0A0A] border-[#C8FF00]'
                    : 'bg-[#141414] text-[#D4D4D4] border-white/15 hover:border-white/40'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'products' && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#A3A3A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search product, seller, category..."
                aria-label="Search marketplace listings"
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#141414] border border-white/25 rounded-lg text-[#F7F5F0] placeholder:text-[#737373] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
          )}

          {tab === 'users' && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#A3A3A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, username, email..."
                aria-label="Search users"
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#141414] border border-white/25 rounded-lg text-[#F7F5F0] placeholder:text-[#737373] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
          )}

          {tab === 'orders' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  'all',
                  'paid_held',
                  'ready_for_pickup',
                  'inspection_window',
                  'disputed',
                  'completed',
                  'refunded',
                  'pending',
                  'cancelled',
                ] as OrderFilter[]
              ).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOrderFilter(status)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-bold rounded-md border capitalize whitespace-nowrap cursor-pointer ${
                    orderFilter === status
                      ? 'bg-[#F7F5F0] text-[#0A0A0A] border-[#F7F5F0]'
                      : 'bg-[#141414] text-[#A3A3A3] border-white/15 hover:border-white/40'
                  }`}
                >
                  {status.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Role filter chips for Users tab */}
        {tab === 'users' && !loading && (
          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter users by role">
            {(
              [
                { id: 'all', label: `All (${roleCounts.all})` },
                { id: 'buyer', label: `Buyers (${roleCounts.buyer})` },
                { id: 'vendor', label: `Vendors (${roleCounts.vendor})` },
                { id: 'admin', label: `Admins (${roleCounts.admin})` },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                aria-pressed={roleFilter === chip.id}
                onClick={() => setRoleFilter(chip.id)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border whitespace-nowrap tabular-nums transition-colors cursor-pointer ${
                  roleFilter === chip.id
                    ? 'bg-[#F7F5F0] text-[#0A0A0A] border-[#F7F5F0]'
                    : 'bg-[#141414] text-[#D4D4D4] border-white/15 hover:border-white/40'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}

        {/* Content Panels */}
        {loading ? (
          <div className="mt-6 h-72 bg-[#141414] border border-white/10 rounded-xl animate-pulse" />
        ) : tab === 'stores' ? (
          <section className="mt-6 bg-[#141414] border border-white/15 rounded-xl overflow-hidden">
            {displayedStores.length === 0 ? (
              <div className="p-14 text-center">
                <p className="text-base font-extrabold text-[#F7F5F0]">
                  {pendingOnly ? 'No pending seller approvals' : 'No registered sellers yet'}
                </p>
                <p className="mt-1 text-sm text-[#A3A3A3]">
                  {pendingOnly
                    ? 'Every seller has been reviewed.'
                    : 'Use Admin Tools in the bottom-right corner to seed sample sellers.'}
                </p>
                {pendingOnly && (
                  <button
                    type="button"
                    onClick={() => setPendingOnly(false)}
                    className="mt-4 px-4 py-2 text-xs font-bold bg-[#C8FF00] text-[#0A0A0A] rounded-lg cursor-pointer"
                  >
                    Show All Sellers
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0A0A0A] border-b border-white/15 text-xs font-bold text-[#A3A3A3]">
                    <tr>
                      <th className="px-5 py-3.5">Seller / Store</th>
                      <th className="px-5 py-3.5">Category</th>
                      <th className="px-5 py-3.5">Owner</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Verified</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {displayedStores.map((store) => {
                      const effStatus = getEffectiveStoreStatus(store);
                      const busy = busyId === store.id;

                      return (
                        <tr key={store.id} className="hover:bg-white/[0.03]">
                          <td className="px-5 py-4">
                            <p className="font-bold text-[#F7F5F0]">{store.name}</p>
                            <p className="text-xs text-[#737373] max-w-[240px] truncate">
                              {store.location}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-[#D4D4D4] whitespace-nowrap">
                            {store.category === 'Cosmetics' ? 'Skincare & Cosmetics' : store.category}
                          </td>
                          <td className="px-5 py-4 text-xs text-[#A3A3A3] max-w-[160px] truncate">
                            {store.ownerId}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold rounded capitalize border ${
                                effStatus === 'approved'
                                  ? 'bg-[#C8FF00] text-[#0A0A0A] border-[#C8FF00]'
                                  : effStatus === 'pending'
                                    ? 'bg-[#FFF3CD] text-[#0A0A0A] border-[#FFF3CD]'
                                    : 'bg-rose-950 text-rose-200 border-rose-700'
                              }`}
                            >
                              {effStatus === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                              {effStatus === 'pending' && <Clock className="w-3 h-3" />}
                              {effStatus === 'suspended' && <XCircle className="w-3 h-3" />}
                              <span>{effStatus}</span>
                            </span>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <select
                              value={getEffectiveVerificationStatus(store)}
                              disabled={busy}
                              onChange={(e) =>
                                void handleVerificationChange(
                                  store,
                                  e.target.value as VerificationStatus
                                )
                              }
                              aria-label={`Verification status for ${store.name}`}
                              className={`h-10 px-2.5 text-xs font-bold rounded-md border focus:outline-none disabled:opacity-50 cursor-pointer ${
                                getEffectiveVerificationStatus(store) === 'verified'
                                  ? 'bg-emerald-950 text-emerald-200 border-emerald-500/60'
                                  : getEffectiveVerificationStatus(store) === 'pending'
                                    ? 'bg-amber-950 text-amber-200 border-amber-500/60'
                                    : 'bg-[#0A0A0A] text-[#D4D4D4] border-white/30'
                              }`}
                            >
                              <option value="unverified">Unverified</option>
                              <option value="pending">Pending</option>
                              <option value="verified">Verified</option>
                            </select>
                          </td>
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {effStatus !== 'approved' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleStoreStatus(store, 'approved')}
                                  className="px-3 py-1.5 text-xs font-extrabold bg-[#C8FF00] text-[#0A0A0A] rounded-md hover:bg-[#B9EE00] disabled:opacity-50 cursor-pointer"
                                >
                                  Approve
                                </button>
                              )}
                              {effStatus !== 'suspended' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleStoreStatus(store, 'suspended')}
                                  className="px-3 py-1.5 text-xs font-bold bg-transparent text-[#F7F5F0] border border-white/25 rounded-md hover:border-rose-500 hover:text-rose-300 disabled:opacity-50 cursor-pointer"
                                >
                                  Suspend
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setPendingAction({ type: 'delete-store', store })}
                                className="p-2 text-[#A3A3A3] hover:text-rose-400 hover:bg-white/10 rounded-md cursor-pointer disabled:opacity-50"
                                aria-label={`Delete ${store.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : tab === 'products' ? (
          <section className="mt-6 bg-[#141414] border border-white/15 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0F0F0F] border-b border-white/15 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-[#A3A3A3] tabular-nums">
                <span className="font-bold text-[#F7F5F0]">
                  {products.length} {products.length === 1 ? 'listing' : 'listings'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {seedProductsCount} seeded {seedProductsCount === 1 ? 'example' : 'examples'}
                </span>
              </div>
              <div className="relative z-10 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void seedMarketplace()}
                  disabled={seeding || deleting || actionInFlight}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-[#0A0A0A] bg-[#C8FF00] border-[1.5px] border-[#C8FF00] rounded-lg hover:bg-[#B9EE00] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>{seeding ? 'Seeding...' : 'Seed Products'}</span>
                </button>
                <button
                  type="button"
                  disabled={(taggedSeedTotal === 0 && totalCatalogCount === 0) || seeding || deleting}
                  onClick={() => openCleanupModal(taggedSeedTotal > 0 ? 'tagged' : 'all')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-lg border-[1.5px] border-red-500 text-red-400 bg-transparent hover:bg-red-600 hover:text-white disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-red-400 disabled:cursor-not-allowed transition-colors tabular-nums cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete all seeds ({taggedSeedTotal})</span>
                </button>
                <button
                  type="button"
                  disabled={totalCatalogCount === 0 || seeding || deleting}
                  onClick={() => openCleanupModal('all')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-red-400/50 text-red-300 bg-red-950/40 hover:bg-red-600 hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors tabular-nums cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    Clear ALL ({totalProductCount}P, {totalStoreCount}S)
                  </span>
                </button>
              </div>
            </div>
            {displayedProducts.length === 0 ? (
              <div className="p-14 text-center">
                <Package className="w-7 h-7 text-[#737373] mx-auto mb-3" />
                <p className="text-base font-extrabold text-[#F7F5F0]">
                  {products.length === 0
                    ? 'No marketplace listings yet'
                    : 'No listings match your search'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0A0A0A] border-b border-white/15 text-xs font-bold text-[#A3A3A3]">
                    <tr>
                      <th className="px-5 py-3.5">Listing</th>
                      <th className="px-5 py-3.5">Seller</th>
                      <th className="px-5 py-3.5">Category</th>
                      <th className="px-5 py-3.5 text-right">Price</th>
                      <th className="px-5 py-3.5">Availability</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {displayedProducts.map((product) => {
                      const inStock = product.isAvailable && product.stock > 0;
                      return (
                        <tr key={product.id} className="hover:bg-white/[0.03]">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <SafeImage
                                src={product.imageUrl}
                                alt={product.name}
                                className="w-11 h-11 rounded-md object-cover border border-white/15 bg-[#1F1F1F] shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="font-bold text-[#F7F5F0] truncate max-w-[220px]">
                                    {product.name}
                                  </p>
                                  {isTaggedSeed(product) && (
                                    <span
                                      className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide bg-amber-400/15 text-amber-300 border border-amber-400/40 rounded shrink-0"
                                      title="Seeded example product"
                                    >
                                      SEED
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#737373] truncate max-w-[200px]">
                                  {product.id}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-[#D4D4D4] whitespace-nowrap">
                            {product.storeName}
                          </td>
                          <td className="px-5 py-3.5 text-[#D4D4D4] whitespace-nowrap">
                            {product.category === 'Cosmetics'
                              ? 'Skincare & Cosmetics'
                              : product.category}
                          </td>
                          <td className="px-5 py-3.5 text-right font-extrabold text-[#F7F5F0] tabular-nums whitespace-nowrap">
                            {formatNaira(product.price)}
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-bold rounded ${
                                inStock
                                  ? 'bg-[#C8FF00] text-[#0A0A0A]'
                                  : 'bg-rose-950 text-rose-200 border border-rose-700'
                              }`}
                            >
                              {inStock ? `In stock (${product.stock})` : 'Unavailable'}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ type: 'delete-product', product })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-300 border border-rose-500/40 rounded-md hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors cursor-pointer"
                              aria-label={`Delete ${product.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : tab === 'users' ? (
          <section className="mt-4 bg-[#141414] border border-white/15 rounded-xl overflow-hidden">
            {displayedUsers.length === 0 ? (
              <div className="p-14 text-center">
                <p className="text-base font-extrabold text-[#F7F5F0]">
                  No users match your filter
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0A0A0A] border-b border-white/15 text-xs font-bold text-[#A3A3A3]">
                    <tr>
                      <th className="px-5 py-3.5">User</th>
                      <th className="px-5 py-3.5">Email</th>
                      <th className="px-5 py-3.5">Verified</th>
                      <th className="px-5 py-3.5">Joined</th>
                      <th className="px-5 py-3.5 text-right">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {displayedUsers.map((u) => {
                      const isPrimaryAdmin = u.email.toLowerCase() === ADMIN_EMAIL;
                      const isSelf = Boolean(currentUser?.uid && u.uid === currentUser.uid);
                      const roleValue: UserRole = isPrimaryAdmin ? 'admin' : normalizeRole(u.role);
                      return (
                        <tr key={u.uid} className="hover:bg-white/[0.03]">
                          <td className="px-5 py-4 whitespace-nowrap">
                            <p className="font-bold text-[#F7F5F0]">
                              {u.name || (u.username ? `@${u.username}` : 'Member')}
                            </p>
                            {u.username && (
                              <p className="text-xs text-[#737373]">@{u.username}</p>
                            )}
                          </td>
                          <td className="px-5 py-4 text-[#D4D4D4] whitespace-nowrap">{u.email}</td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-0.5 text-[11px] font-bold rounded ${
                                u.emailVerified
                                  ? 'bg-[#C8FF00] text-[#0A0A0A]'
                                  : 'bg-white/10 text-[#A3A3A3]'
                              }`}
                            >
                              {u.emailVerified ? 'Verified' : 'Unverified'}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-xs text-[#A3A3A3] whitespace-nowrap">
                            {formatOrderDate(u.createdAt)}
                          </td>
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            {isPrimaryAdmin ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold bg-[#F7F5F0] text-[#0A0A0A] rounded">
                                <ShieldCheck className="w-3 h-3" />
                                <span>admin (locked)</span>
                              </span>
                            ) : isSelf ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold bg-[#C8FF00] text-[#0A0A0A] rounded">
                                <ShieldCheck className="w-3 h-3" />
                                <span>{roleValue} (you)</span>
                              </span>
                            ) : (
                              <select
                                value={roleValue}
                                disabled={busyId === u.uid}
                                onChange={(e) => handleRoleSelect(u, e.target.value)}
                                aria-label={`Role for ${u.email}`}
                                className="h-9 px-2.5 text-xs font-bold bg-[#0A0A0A] text-[#F7F5F0] border border-white/30 rounded-md focus:outline-none focus:border-[#C8FF00] disabled:opacity-50"
                              >
                                <option value="buyer">buyer</option>
                                <option value="vendor">vendor</option>
                                <option value="admin">admin</option>
                              </select>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : tab === 'disputes' ? (
          <section className="mt-6 space-y-4">
            {disputedOrders.length === 0 ? (
              <div className="bg-[#141414] border border-white/15 rounded-xl p-14 text-center">
                <CheckCircle2 className="w-8 h-8 text-[#C8FF00] mx-auto mb-3" />
                <p className="text-base font-extrabold text-[#F7F5F0]">No open disputes</p>
                <p className="mt-1 text-sm text-[#A3A3A3]">
                  All escrow orders are running smoothly. Disputes opened by buyers will appear here.
                </p>
              </div>
            ) : (
              disputedOrders.map((order) => (
                <article
                  key={order.id}
                  className="bg-[#141414] border border-rose-500/60 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                    <div>
                      <p className="text-sm font-extrabold text-[#C8FF00] tabular-nums">
                        Order #{order.id.slice(-8).toUpperCase()}
                      </p>
                      <p className="text-xs text-[#A3A3A3]">
                        {order.buyerName} ({order.buyerEmail}) ·{' '}
                        {Array.from(new Set(order.items.map((i) => i.storeName))).join(', ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-white tabular-nums">
                        {formatNaira(order.totalAmount)}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-rose-950 text-rose-200 border border-rose-500/60 rounded">
                        <AlertTriangle className="w-3 h-3" />
                        Disputed
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-rose-950/40 border border-rose-500/40 text-sm text-rose-100">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-rose-300 mb-1">
                      Buyer Dispute Reason
                    </p>
                    <p>{order.disputeReason || 'No reason provided.'}</p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-[#A3A3A3]">
                      Admin Resolution Note (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={disputeNotes[order.id] || ''}
                      onChange={(e) =>
                        setDisputeNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      placeholder="e.g. Verified photo evidence with buyer & vendor..."
                      className="w-full h-11 px-3 text-sm bg-[#0A0A0A] text-[#F7F5F0] border border-white/25 rounded-lg focus:outline-none focus:border-[#C8FF00]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({
                          type: 'resolve-dispute',
                          order,
                          resolution: 'refund',
                          note: disputeNotes[order.id] || '',
                        })
                      }
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-extrabold text-white bg-rose-600 border border-rose-400 rounded-lg hover:bg-rose-700 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Resolve &amp; Refund</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({
                          type: 'resolve-dispute',
                          order,
                          resolution: 'release',
                          note: disputeNotes[order.id] || '',
                        })
                      }
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-extrabold text-[#0A0A0A] bg-[#C8FF00] border border-[#C8FF00] rounded-lg hover:bg-[#B9EE00] cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Resolve &amp; Release</span>
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>
        ) : (
          <section className="mt-6 bg-[#141414] border border-white/15 rounded-xl overflow-hidden">
            {displayedOrders.length === 0 ? (
              <div className="p-14 text-center">
                <p className="text-base font-extrabold text-[#F7F5F0]">
                  No orders match this status filter
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0A0A0A] border-b border-white/15 text-xs font-bold text-[#A3A3A3]">
                    <tr>
                      <th className="px-5 py-3.5">Order ID</th>
                      <th className="px-5 py-3.5">Buyer</th>
                      <th className="px-5 py-3.5">Seller(s)</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5 text-right">Amount</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Escrow Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {displayedOrders.map((order) => {
                      const canForceRelease =
                        order.status === 'inspection_window' &&
                        isInspectionWindowExpired(order.inspectionEndsAt);
                      return (
                        <tr key={order.id} className="hover:bg-white/[0.03]">
                          <td className="px-5 py-4 text-xs font-extrabold text-[#C8FF00] tabular-nums whitespace-nowrap">
                            #{order.id.slice(-8).toUpperCase()}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-bold text-[#F7F5F0]">{order.buyerName}</p>
                            <p className="text-xs text-[#737373]">{order.buyerEmail}</p>
                          </td>
                          <td className="px-5 py-4 text-xs text-[#D4D4D4]">
                            {Array.from(new Set(order.items.map((i) => i.storeName))).join(', ')}
                          </td>
                          <td className="px-5 py-4 text-xs text-[#A3A3A3] whitespace-nowrap">
                            {formatOrderDate(order.createdAt)}
                          </td>
                          <td className="px-5 py-4 text-right font-extrabold text-[#F7F5F0] tabular-nums whitespace-nowrap">
                            {formatNaira(order.totalAmount)}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2.5 py-0.5 text-[11px] font-bold rounded capitalize ${
                                order.status === 'completed'
                                  ? 'bg-[#C8FF00] text-[#0A0A0A]'
                                  : order.status === 'ready' || order.status === 'ready_for_pickup' || order.status === 'paid_held'
                                    ? 'bg-sky-200 text-[#0A0A0A]'
                                    : order.status === 'inspection_window'
                                      ? 'bg-amber-200 text-[#0A0A0A]'
                                      : order.status === 'disputed' || order.status === 'cancelled'
                                        ? 'bg-rose-950 text-rose-200'
                                        : order.status === 'refunded'
                                          ? 'bg-purple-950 text-purple-200'
                                          : 'bg-[#FFF3CD] text-[#0A0A0A]'
                              }`}
                            >
                              {order.status.replace(/_/g, ' ')}
                            </span>
                            {order.status === 'inspection_window' && (
                              <p className="mt-1 text-[10px] text-[#A3A3A3] inline-flex items-center gap-1 ml-1">
                                <Timer className="w-3 h-3" />
                                {formatRemainingTime(order.inspectionEndsAt)}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            {canForceRelease ? (
                              <button
                                type="button"
                                onClick={() => setPendingAction({ type: 'force-release', order })}
                                className="min-h-[38px] px-3 py-1.5 text-xs font-extrabold bg-[#C8FF00] text-[#0A0A0A] rounded-md hover:bg-[#B9EE00] cursor-pointer"
                              >
                                Force Release
                              </button>
                            ) : order.status === 'disputed' ? (
                              <button
                                type="button"
                                onClick={() => setTab('disputes')}
                                className="min-h-[38px] px-3 py-1.5 text-xs font-bold bg-rose-950 text-rose-200 border border-rose-500/50 rounded-md hover:bg-rose-800 cursor-pointer"
                              >
                                Review Dispute
                              </button>
                            ) : (
                              <span className="text-xs text-[#737373]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      {confirmationModal}
    </main>
  );
}
