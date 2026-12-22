import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import {
  listAllOrdersAdmin,
  listAllStoresAdmin,
  listProducts,
  toggleStoreApproval,
} from '../services/db';
import type { Order, OrderStatus, Product, Store } from '../types';
import { formatNaira, formatOrderDate } from '../utils/format';

type Tab = 'stores' | 'orders';
type OrderFilter = 'all' | OrderStatus;

export function AdminDashboard() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('stores');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');

  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadPlatformData = async () => {
    setLoading(true);
    try {
      const [allStores, allProducts, allOrders] = await Promise.all([
        listAllStoresAdmin(),
        listProducts(200),
        listAllOrdersAdmin(),
      ]);
      setStores(allStores);
      setProducts(allProducts);
      setOrders(allOrders);
    } catch (error) {
      showToast(
        getFriendlyErrorMessage(
          error,
          'Admin access required to load all sellers and platform orders.'
        ),
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPlatformData();
  }, []);

  const stats = useMemo(() => {
    const approvedStores = stores.filter((s) => s.isApproved).length;
    const pendingStores = stores.length - approvedStores;
    const gmv = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    return {
      totalStores: stores.length,
      approvedStores,
      pendingStores,
      totalProducts: products.length,
      totalOrders: orders.length,
      gmv,
    };
  }, [stores, products, orders]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const handleToggleApproval = async (store: Store) => {
    setTogglingId(store.id);
    const nextApproved = !store.isApproved;
    try {
      await toggleStoreApproval(store.id, nextApproved);
      setStores((prev) =>
        prev.map((s) => (s.id === store.id ? { ...s, isApproved: nextApproved } : s))
      );
      showToast(
        nextApproved
          ? `${store.name} verified and published.`
          : `${store.name} suspended and hidden from public marketplace.`,
        'success'
      );
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to update seller verification.'), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-28 md:pb-24">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b-[1.5px] border-[#0D0D0D]/15">
        <div>
          <p className="inline-block px-2 py-0.5 bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] text-[11px] font-extrabold text-[#0D0D0D] rounded">
            Platform Governance
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0D0D0D] tracking-tight">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#525252]">
            Verify sellers, manage approvals, and monitor marketplace-wide orders.
          </p>
        </div>

        <button
          type="button"
          onClick={loadPlatformData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#C8FF00] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Platform KPI Grid */}
      <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl p-5">
          <p className="text-xs font-bold text-[#525252]">Total Sellers</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0D0D0D] tabular-nums">
            {stats.totalStores}
          </p>
          <p className="mt-1 text-xs font-medium text-[#525252] tabular-nums">
            {stats.approvedStores} verified · {stats.pendingStores} suspended
          </p>
        </div>
        <div className="vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl p-5">
          <p className="text-xs font-bold text-[#525252]">Total Listings</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0D0D0D] tabular-nums">
            {stats.totalProducts}
          </p>
          <p className="mt-1 text-xs font-medium text-[#525252]">Products & services</p>
        </div>
        <div className="vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl p-5">
          <p className="text-xs font-bold text-[#525252]">Platform Orders</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0D0D0D] tabular-nums">
            {stats.totalOrders}
          </p>
          <p className="mt-1 text-xs font-medium text-[#525252]">All statuses</p>
        </div>
        <div className="bg-[#0D0D0D] text-white border-[1.5px] border-[#0D0D0D] shadow-[3px_3px_0px_#C8FF00] rounded-xl p-5">
          <p className="text-xs font-bold text-[#D4D4D4]">Total GMV</p>
          <p className="mt-2 text-3xl font-extrabold text-[#C8FF00] tabular-nums">
            {formatNaira(stats.gmv)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#A3A3A3]">Excludes cancelled</p>
        </div>
      </section>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'stores'}
            onClick={() => setTab('stores')}
            className={`px-4 py-2 text-sm font-bold border-[1.5px] rounded-lg transition-all cursor-pointer tabular-nums ${
              tab === 'stores'
                ? 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D] shadow-[2px_2px_0px_#0D0D0D]'
                : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/30 hover:border-[#0D0D0D]'
            }`}
          >
            Sellers ({stores.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'orders'}
            onClick={() => setTab('orders')}
            className={`px-4 py-2 text-sm font-bold border-[1.5px] rounded-lg transition-all cursor-pointer tabular-nums ${
              tab === 'orders'
                ? 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D] shadow-[2px_2px_0px_#0D0D0D]'
                : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/30 hover:border-[#0D0D0D]'
            }`}
          >
            All Orders ({orders.length})
          </button>
        </div>

        {tab === 'orders' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['all', 'pending', 'ready', 'completed', 'cancelled'] as OrderFilter[]).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOrderFilter(status)}
                  className={`px-3 py-1.5 text-xs font-bold border-[1.5px] rounded-lg capitalize whitespace-nowrap cursor-pointer ${
                    orderFilter === status
                      ? 'bg-[#0D0D0D] text-[#C8FF00] border-[#0D0D0D]'
                      : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/30 hover:border-[#0D0D0D]'
                  }`}
                >
                  {status}
                </button>
              )
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-6 h-64 bg-[#EAE6DC] rounded-xl animate-pulse" />
      ) : tab === 'stores' ? (
        <section className="mt-6 vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl overflow-hidden">
          {stores.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-extrabold text-[#0D0D0D]">No sellers registered yet</p>
              <p className="mt-1 text-xs text-[#525252]">
                Use Dev Tools to seed the sample sellers and listings.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F5F0] border-b-[1.5px] border-[#0D0D0D] text-xs font-extrabold text-[#0D0D0D]">
                  <tr>
                    <th className="px-5 py-3">Seller</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Availability</th>
                    <th className="px-5 py-3">Hours</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0D0D0D]/10">
                  {stores.map((store) => (
                    <tr key={store.id} className="hover:bg-[#F7F5F0]/60">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#0D0D0D]">{store.name}</p>
                        <p className="text-xs font-medium text-[#737373]">{store.id}</p>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#525252]">
                        {store.category === 'Cosmetics' ? 'Skincare & Cosmetics' : store.category}
                      </td>
                      <td className="px-5 py-3.5 text-[#525252] max-w-[240px] truncate">
                        {store.location}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={store.isOpen ? 'open' : 'closed'} />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={store.isApproved ? 'approved' : 'unapproved'} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={togglingId === store.id}
                          onClick={() => handleToggleApproval(store)}
                          className={`px-3.5 py-1.5 text-xs font-extrabold border-[1.5px] rounded-md transition-colors cursor-pointer disabled:opacity-50 ${
                            store.isApproved
                              ? 'text-rose-800 bg-rose-50 border-rose-800 hover:bg-rose-100'
                              : 'text-[#0D0D0D] bg-[#C8FF00] border-[#0D0D0D] hover:bg-[#B9EE00]'
                          }`}
                        >
                          {store.isApproved ? 'Suspend' : 'Verify & Approve'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="mt-6 vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl overflow-hidden">
          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-extrabold text-[#0D0D0D]">No orders match this filter</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F5F0] border-b-[1.5px] border-[#0D0D0D] text-xs font-extrabold text-[#0D0D0D]">
                  <tr>
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-5 py-3">Buyer</th>
                    <th className="px-5 py-3">Sellers</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0D0D0D]/10">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F7F5F0]/60">
                      <td className="px-5 py-3.5 text-xs font-extrabold text-[#0D0D0D] tabular-nums whitespace-nowrap">
                        #{order.id.slice(-8).toUpperCase()}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#0D0D0D]">{order.buyerName}</p>
                        <p className="text-xs text-[#525252]">{order.buyerPhone}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-[#525252]">
                        {Array.from(new Set(order.items.map((i) => i.storeName))).join(', ')}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#525252] whitespace-nowrap">
                        {formatOrderDate(order.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-extrabold text-[#0D0D0D] tabular-nums whitespace-nowrap">
                        {formatNaira(order.totalAmount)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <StatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
