import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingBag, Store } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import { listOrdersByBuyer } from '../services/db';
import type { Order } from '../types';
import { formatNaira, formatOrderDate } from '../utils/format';

export function OrderHistory() {
  const { user, authReady } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady || !user) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    async function loadOrders() {
      setLoading(true);
      try {
        const data = await listOrdersByBuyer(user!.uid);
        if (!cancelled) setOrders(data);
      } catch (error) {
        if (!cancelled) {
          showToast(getFriendlyErrorMessage(error, 'Failed to load your orders.'), 'error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadOrders();
    return () => {
      cancelled = true;
    };
  }, [user, authReady, showToast]);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Order History
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track pickup and campus delivery status across all your campus orders.
          </p>
        </div>
        <Link
          to="/"
          className="px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          Browse Stores
        </Link>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-12 border border-slate-200 rounded-xl bg-slate-50 px-6 py-16 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-white border border-slate-200 text-slate-400 mb-4">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">No orders yet</h2>
          <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">
            Once you complete a simulated checkout, your receipt and fulfillment status will appear
            here.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <article
              key={order.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="px-5 sm:px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="font-mono font-semibold text-slate-900">
                    #{order.id.slice(-8).toUpperCase()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatOrderDate(order.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">
                    {order.deliveryOption === 'campus_delivery'
                      ? 'Campus Delivery'
                      : 'Store Pickup'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={order.paymentStatus} />
                  <StatusBadge status={order.status} />
                </div>
              </div>

              <div className="p-5 sm:p-6 divide-y divide-slate-100">
                {order.items.map((item, idx) => (
                  <div
                    key={`${order.id}-${item.productId}-${idx}`}
                    className="py-3 first:pt-0 last:pb-0 flex items-center gap-4"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-14 h-14 rounded-md object-cover bg-slate-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500 inline-flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-emerald-700" />
                        <span>{item.storeName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          Qty {item.quantity} × {formatNaira(item.price)}
                        </span>
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatNaira(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="text-xs text-slate-500 flex items-center gap-2 min-w-0">
                  <Package className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {order.deliveryNote || 'No extra note'} · {order.buyerPhone}
                  </span>
                </div>
                <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  Total {formatNaira(order.totalAmount)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
