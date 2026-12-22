import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldOff,
  Store as StoreIcon,
  Trash2,
  Users,
  XCircle,
  ShoppingBag,
  Layers,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { ADMIN_EMAIL, getFriendlyErrorMessage } from '../firebase';
import {
  deleteStoreAdmin,
  getEffectiveStoreStatus,
  listAllOrdersAdmin,
  listAllStoresAdmin,
  listAllUsersAdmin,
  listProducts,
  subscribeAllOrdersAdmin,
  subscribeAllProductsAdmin,
  subscribeAllStoresAdmin,
  subscribeAllUsersAdmin,
  toggleStoreVerifiedAdmin,
  updateStoreStatusAdmin,
  updateUserRoleAdmin,
} from '../services/db';
import type { Order, OrderStatus, Product, Store, StoreStatus, UserProfile } from '../types';
import { formatNaira, formatOrderDate } from '../utils/format';

type Tab = 'stores' | 'users' | 'orders';
type OrderFilter = 'all' | OrderStatus;

export function AdminDashboard() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('stores');
  const [pendingOnly, setPendingOnly] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Live Firestore subscriptions
  useEffect(() => {
    let loadedCount = 0;
    const markReady = () => {
      loadedCount += 1;
      if (loadedCount >= 2) setLoading(false);
    };

    const onSubError = (error: unknown) => {
      showToast(getFriendlyErrorMessage(error, 'Live admin sync error.'), 'error');
      setLoading(false);
    };

    const unsubUsers = subscribeAllUsersAdmin((data) => {
      setUsers(data);
      markReady();
    }, onSubError);

    const unsubStores = subscribeAllStoresAdmin((data) => {
      setStores(data);
      markReady();
    }, onSubError);

    const unsubProducts = subscribeAllProductsAdmin((data) => {
      setProducts(data);
    }, onSubError);

    const unsubOrders = subscribeAllOrdersAdmin((data) => {
      setOrders(data);
      markReady();
    }, onSubError);

    return () => {
      unsubUsers();
      unsubStores();
      unsubProducts();
      unsubOrders();
    };
  }, [showToast]);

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
      showToast('Synced live data from Firestore.', 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to sync data.'), 'error');
    } finally {
      setSyncing(false);
    }
  };

  const stats = useMemo(() => {
    const pendingApprovals = stores.filter((s) => getEffectiveStoreStatus(s) === 'pending').length;
    const activeListings = products.filter((p) => p.isAvailable && p.stock > 0).length;
    const gmv = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    return {
      totalUsers: users.length,
      totalStores: stores.length,
      pendingApprovals,
      activeListings,
      totalOrders: orders.length,
      gmv,
    };
  }, [users, stores, products, orders]);

  const displayedStores = useMemo(() => {
    if (!pendingOnly) return stores;
    return stores.filter((s) => getEffectiveStoreStatus(s) === 'pending');
  }, [stores, pendingOnly]);

  const displayedUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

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

  const handleToggleVerified = async (store: Store) => {
    setBusyId(store.id);
    const current = store.isVerified ?? store.isApproved;
    try {
      await toggleStoreVerifiedAdmin(store.id, !current);
      showToast(
        !current ? `${store.name} verified badge enabled.` : `${store.name} verified badge removed.`,
        'success'
      );
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to toggle verified status.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteStore = async (store: Store) => {
    setBusyId(store.id);
    try {
      await deleteStoreAdmin(store.id);
      setConfirmDeleteId(null);
      showToast(`Deleted seller "${store.name}".`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to delete seller.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (targetUser: UserProfile, nextRole: 'buyer' | 'vendor') => {
    if (targetUser.email.toLowerCase() === ADMIN_EMAIL) {
      showToast('The primary admin account role cannot be modified here.', 'info');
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

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#0A0A0A] text-[#F7F5F0] pb-28 md:pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/15">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#C8FF00] text-[#0A0A0A] text-[11px] font-extrabold rounded-md">
              <ShieldCheck className="w-3.5 h-3.5 stroke-[2.4]" />
              <span>Single-Admin Console</span>
            </div>
            <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#F7F5F0]">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#A3A3A3]">
              Live Firestore oversight for sellers, users, listings, and marketplace orders.
            </p>
          </div>

          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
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
              onClick={() => void handleManualSync()}
              disabled={syncing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-[#0A0A0A] bg-[#F7F5F0] border-[1.5px] border-[#F7F5F0] rounded-lg hover:bg-[#C8FF00] hover:border-[#C8FF00] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing...' : 'Sync Live Data'}</span>
            </button>
          </div>
        </div>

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
                { id: 'stores', label: `Sellers & Stores (${stores.length})` },
                { id: 'users', label: `Users (${users.length})` },
                { id: 'orders', label: `Orders Overview (${orders.length})` },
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

          {tab === 'users' && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#A3A3A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search username, email, role..."
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#141414] border border-white/25 rounded-lg text-[#F7F5F0] placeholder:text-[#737373] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
          )}

          {tab === 'orders' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(['all', 'pending', 'ready', 'completed', 'cancelled'] as OrderFilter[]).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderFilter(status)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md border capitalize whitespace-nowrap cursor-pointer ${
                      orderFilter === status
                        ? 'bg-[#F7F5F0] text-[#0A0A0A] border-[#F7F5F0]'
                        : 'bg-[#141414] text-[#A3A3A3] border-white/15 hover:border-white/40'
                    }`}
                  >
                    {status}
                  </button>
                )
              )}
            </div>
          )}
        </div>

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
                      const isVerified = store.isVerified ?? store.isApproved;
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
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleToggleVerified(store)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded border transition-colors cursor-pointer disabled:opacity-50 ${
                                isVerified
                                  ? 'bg-white/10 text-[#C8FF00] border-[#C8FF00]/50 hover:bg-white/20'
                                  : 'bg-transparent text-[#A3A3A3] border-white/20 hover:border-white/50'
                              }`}
                            >
                              {isVerified ? (
                                <>
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>Verified</span>
                                </>
                              ) : (
                                <>
                                  <ShieldOff className="w-3.5 h-3.5" />
                                  <span>Unverified</span>
                                </>
                              )}
                            </button>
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
                              {confirmDeleteId === store.id ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteStore(store)}
                                  className="px-3 py-1.5 text-xs font-extrabold bg-rose-600 text-white rounded-md hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
                                >
                                  Confirm
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmDeleteId(store.id)}
                                  className="p-1.5 text-[#A3A3A3] hover:text-rose-400 hover:bg-white/10 rounded-md cursor-pointer"
                                  aria-label={`Delete ${store.name}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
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
        ) : tab === 'users' ? (
          <section className="mt-6 bg-[#141414] border border-white/15 rounded-xl overflow-hidden">
            {displayedUsers.length === 0 ? (
              <div className="p-14 text-center">
                <p className="text-base font-extrabold text-[#F7F5F0]">No users match your search</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0A0A0A] border-b border-white/15 text-xs font-bold text-[#A3A3A3]">
                    <tr>
                      <th className="px-5 py-3.5">Username</th>
                      <th className="px-5 py-3.5">Email</th>
                      <th className="px-5 py-3.5">Verified</th>
                      <th className="px-5 py-3.5">Joined</th>
                      <th className="px-5 py-3.5 text-right">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {displayedUsers.map((u) => {
                      const isPrimaryAdmin = u.email.toLowerCase() === ADMIN_EMAIL;
                      return (
                        <tr key={u.uid} className="hover:bg-white/[0.03]">
                          <td className="px-5 py-4 font-bold text-[#F7F5F0] whitespace-nowrap">
                            {u.username ? `@${u.username}` : u.name}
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
                            ) : (
                              <select
                                value={u.role === 'vendor' ? 'vendor' : 'buyer'}
                                disabled={busyId === u.uid}
                                onChange={(e) =>
                                  void handleRoleChange(u, e.target.value as 'buyer' | 'vendor')
                                }
                                aria-label={`Role for ${u.email}`}
                                className="h-8 px-2.5 text-xs font-bold bg-[#0A0A0A] text-[#F7F5F0] border border-white/30 rounded-md focus:outline-none focus:border-[#C8FF00]"
                              >
                                <option value="buyer">buyer</option>
                                <option value="vendor">vendor</option>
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
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {displayedOrders.map((order) => (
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
                                : order.status === 'ready'
                                  ? 'bg-sky-200 text-[#0A0A0A]'
                                  : order.status === 'cancelled'
                                    ? 'bg-rose-950 text-rose-200'
                                    : 'bg-[#FFF3CD] text-[#0A0A0A]'
                            }`}
                          >
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
