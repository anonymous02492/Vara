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
          'Admin access required to load all stores and platform orders.'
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
          ? `${store.name} approved and published on Home.`
          : `${store.name} suspended and hidden from public storefront.`,
        'success'
      );
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to update store approval.'), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-emerald-700">Platform Governance</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Approve verified campus merchants and monitor marketplace-wide orders.
          </p>
        </div>

        <button
          type="button"
          onClick={loadPlatformData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Platform KPI Grid */}
      <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Total Stores</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.totalStores}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {stats.approvedStores} approved · {stats.pendingStores} suspended
          </p>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Total Products</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.totalProducts}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across all categories</p>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Platform Orders</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.totalOrders}
          </p>
          <p className="mt-1 text-xs text-slate-500">All statuses</p>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Total GMV</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatNaira(stats.gmv)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Excludes cancelled orders</p>
        </div>
      </section>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'stores'}
            onClick={() => setTab('stores')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'stores' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Stores Management ({stores.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'orders'}
            onClick={() => setTab('orders')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'orders' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Orders ({orders.length})
          </button>
        </div>

        {tab === 'orders' && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['all', 'pending', 'ready', 'completed', 'cancelled'] as OrderFilter[]).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOrderFilter(status)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize whitespace-nowrap cursor-pointer ${
                    orderFilter === status
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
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
        <div className="mt-6 h-64 bg-slate-100 rounded-xl animate-pulse" />
      ) : tab === 'stores' ? (
        <section className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {stores.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-slate-900">No stores registered yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Use Dev Tools to seed the 3 initial campus stores.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Store</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Location</th>
                    <th className="px-5 py-3">Hours</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stores.map((store) => (
                    <tr key={store.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{store.name}</p>
                        <p className="text-xs font-mono text-slate-400">{store.id}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{store.category}</td>
                      <td className="px-5 py-3.5 text-slate-600 max-w-[240px] truncate">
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
                          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50 ${
                            store.isApproved
                              ? 'text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100'
                              : 'text-white bg-emerald-700 hover:bg-emerald-800'
                          }`}
                        >
                          {store.isApproved ? 'Suspend' : 'Approve'}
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
        <section className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-slate-900">No orders match this filter</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-5 py-3">Buyer</th>
                    <th className="px-5 py-3">Stores</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        #{order.id.slice(-8).toUpperCase()}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{order.buyerName}</p>
                        <p className="text-xs text-slate-500">{order.buyerPhone}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {Array.from(new Set(order.items.map((i) => i.storeName))).join(', ')}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {formatOrderDate(order.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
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
