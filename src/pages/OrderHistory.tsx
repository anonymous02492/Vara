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
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-28 md:pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b-[1.5px] border-[#0D0D0D]/15">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D0D0D] tracking-tight">
            Order History
          </h1>
          <p className="mt-1 text-sm text-[#525252]">
            Track pickup and delivery status across all your verified orders.
          </p>
        </div>
        <Link
          to="/"
          className="px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#C8FF00]"
        >
          Browse Sellers
        </Link>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 bg-[#EAE6DC] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-10 vara-surface shadow-[4px_4px_0px_#0D0D0D] rounded-xl px-6 py-14 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] text-[#0D0D0D] mb-4">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h2 className="text-base font-extrabold text-[#0D0D0D]">No orders yet</h2>
          <p className="mt-1 text-sm text-[#525252] max-w-sm mx-auto">
            Once you complete a checkout, your receipt and fulfillment status will appear here.
          </p>
          <Link
            to="/"
            className="vara-btn-accent mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold rounded-lg"
          >
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <article
              key={order.id}
              className="vara-surface rounded-xl overflow-hidden shadow-[3px_3px_0px_#0D0D0D]"
            >
              <div className="px-5 sm:px-6 py-4 bg-[#F7F5F0] border-b-[1.5px] border-[#0D0D0D] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#525252]">
                  <span className="font-extrabold text-[#0D0D0D] tabular-nums">
                    #{order.id.slice(-8).toUpperCase()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatOrderDate(order.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0D0D0D]">
                    {order.deliveryOption === 'campus_delivery'
                      ? 'Direct Delivery'
                      : 'Seller Pickup'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={order.paymentStatus} />
                  <StatusBadge status={order.status} />
                </div>
              </div>

              <div className="p-5 sm:p-6 divide-y divide-[#0D0D0D]/10">
                {order.items.map((item, idx) => (
                  <div
                    key={`${order.id}-${item.productId}-${idx}`}
                    className="py-3 first:pt-0 last:pb-0 flex items-center gap-4"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-14 h-14 rounded-lg object-cover border-[1.5px] border-[#0D0D0D] bg-[#EAE6DC] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#0D0D0D] truncate">{item.name}</p>
                      <p className="mt-0.5 text-xs text-[#525252] inline-flex items-center gap-1.5 flex-wrap">
                        <Store className="w-3.5 h-3.5 text-[#0D0D0D]" />
                        <span className="font-semibold text-[#0D0D0D]">{item.storeName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          Qty {item.quantity} × {formatNaira(item.price)}
                        </span>
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-[#0D0D0D] tabular-nums">
                      {formatNaira(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="px-5 sm:px-6 py-3.5 border-t border-[#0D0D0D]/15 bg-[#F7F5F0]/50 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="text-xs font-medium text-[#525252] flex items-center gap-2 min-w-0">
                  <Package className="w-3.5 h-3.5 shrink-0 text-[#0D0D0D]" />
                  <span className="truncate">
                    {order.deliveryNote || 'No extra note'} · {order.buyerPhone}
                  </span>
                </div>
                <p className="text-base font-extrabold text-[#0D0D0D] tabular-nums">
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
