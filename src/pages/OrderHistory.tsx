import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Package,
  ShoppingBag,
  Store,
  Timer,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { HandoffPinCard } from '../components/HandoffPinCard';
import { SafeImage } from '../components/SafeImage';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import {
  confirmOrderCompleteBuyer,
  getOrderHandoffPin,
  openOrderDisputeBuyer,
  subscribeOrdersByBuyer,
} from '../services/db';
import type { Order } from '../types';
import { formatRemainingTime } from '../utils/escrow';
import { formatNaira, formatOrderDate } from '../utils/format';

export function OrderHistory() {
  const { user, authReady } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [pins, setPins] = useState<Record<string, string | null>>({});
  const [pinLoading, setPinLoading] = useState<Record<string, boolean>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [confirmReleaseOrder, setConfirmReleaseOrder] = useState<Order | null>(null);
  const [releaseBusy, setReleaseBusy] = useState(false);

  const [disputeOrder, setDisputeOrder] = useState<Order | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeBusy, setDisputeBusy] = useState(false);

  // Tick every minute so inspection countdown updates live
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeOrdersByBuyer(
      user.uid,
      (data) => {
        setOrders(data);
        setLoading(false);
      },
      (error) => {
        showToast(getFriendlyErrorMessage(error, 'Failed to load your orders.'), 'error');
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user, authReady, showToast]);

  // Load isolated private handoff PINs only for orders waiting for handoff
  useEffect(() => {
    const needed = orders.filter(
      (o) =>
        (o.status === 'paid_held' || o.status === 'ready_for_pickup') &&
        o.handoffPinHash &&
        pins[o.id] === undefined &&
        !pinLoading[o.id]
    );
    if (needed.length === 0) return;

    for (const order of needed) {
      setPinLoading((prev) => ({ ...prev, [order.id]: true }));
      void getOrderHandoffPin(order.id).then((pin) => {
        setPins((prev) => ({ ...prev, [order.id]: pin }));
        setPinLoading((prev) => ({ ...prev, [order.id]: false }));
      });
    }
  }, [orders, pins, pinLoading]);

  const handleConfirmRelease = async () => {
    if (!confirmReleaseOrder) return;
    setReleaseBusy(true);
    try {
      await confirmOrderCompleteBuyer(confirmReleaseOrder);
      showToast('Item confirmed OK — escrow funds released!', 'success');
      setConfirmReleaseOrder(null);
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not release funds.'), 'error');
    } finally {
      setReleaseBusy(false);
    }
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeOrder) return;
    if (disputeReason.trim().length < 5) {
      showToast('Please describe the issue (at least 5 characters).', 'error');
      return;
    }
    setDisputeBusy(true);
    try {
      await openOrderDisputeBuyer(disputeOrder, disputeReason);
      showToast('Dispute opened. Escrow release is paused while Admin reviews.', 'info');
      setDisputeOrder(null);
      setDisputeReason('');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to open dispute.'), 'error');
    } finally {
      setDisputeBusy(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-28 md:pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b-[1.5px] border-[#0D0D0D]/15">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D0D0D] tracking-tight">
            Order History
          </h1>
          <p className="mt-1 text-sm text-[#525252]">
            Track escrow status, view your handoff PIN &amp; QR code, or manage disputes live.
          </p>
        </div>
        <Link
          to="/"
          className="min-h-[44px] inline-flex items-center px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#C8FF00]"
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
        <div className="mt-10">
          <EmptyState
            icon={ShoppingBag}
            title="No orders yet"
            description="Once you place a test-mode escrow order, your receipt, private 6-digit handoff PIN, and inspection timer will appear here."
            actionLabel="Explore Marketplace"
            actionTo="/"
          />
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => {
            const showPinCard =
              (order.status === 'paid_held' || order.status === 'ready_for_pickup') &&
              Boolean(order.handoffPinHash);
            const canDispute =
              order.status === 'ready_for_pickup' || order.status === 'inspection_window';
            const canReleaseEarly = order.status === 'inspection_window';

            return (
              <article
                key={order.id}
                className="vara-surface rounded-xl overflow-hidden shadow-[3px_3px_0px_#0D0D0D]"
              >
                <div className="px-4 sm:px-6 py-4 bg-[#F7F5F0] border-b-[1.5px] border-[#0D0D0D] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#525252]">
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
                    {order.paymentMode === 'test_mock' && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-400 rounded">
                        <FlaskConical className="w-2.5 h-2.5" />
                        <span>Test</span>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {order.escrowStatus && <StatusBadge status={order.escrowStatus} />}
                    <StatusBadge status={order.status} />
                  </div>
                </div>

                <div className="p-4 sm:p-6 space-y-5">
                  {/* Items */}
                  <div className="divide-y divide-[#0D0D0D]/10">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${order.id}-${item.productId}-${idx}`}
                        className="py-3 first:pt-0 last:pb-0 flex items-center gap-3.5"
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
                        <span className="text-sm font-extrabold text-[#0D0D0D] tabular-nums shrink-0">
                          {formatNaira(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Private 6-digit Handoff PIN + QR */}
                  {showPinCard && (
                    <HandoffPinCard
                      orderId={order.id}
                      pin={pins[order.id] ?? null}
                      loading={Boolean(pinLoading[order.id])}
                    />
                  )}

                  {/* 48-hour Inspection Window notice */}
                  {order.status === 'inspection_window' && (
                    <div className="p-4 rounded-xl bg-amber-50 border-[1.5px] border-amber-500 text-amber-950 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide">
                          <Timer className="w-4 h-4 shrink-0" />
                          <span>Inspection Window Active</span>
                        </span>
                        <span className="text-xs font-extrabold tabular-nums">
                          {formatRemainingTime(order.inspectionEndsAt, nowMs)}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed">
                        Inspect your item carefully. Confirm everything is OK to release escrow
                        funds to the vendor now, or report an issue to pause release.
                      </p>
                    </div>
                  )}

                  {/* Dispute banner */}
                  {order.status === 'disputed' && (
                    <div className="p-4 rounded-xl bg-rose-50 border-[1.5px] border-rose-500 text-rose-950 space-y-1">
                      <p className="text-xs font-extrabold inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Dispute Open — Escrow Frozen</span>
                      </p>
                      <p className="text-xs leading-relaxed">
                        Reason: <strong>{order.disputeReason || 'Under review'}</strong>
                      </p>
                      <p className="text-[11px] text-rose-800">
                        Vara Admin is reviewing this order and will issue a refund or release.
                      </p>
                    </div>
                  )}

                  {/* Resolution note */}
                  {order.resolutionNote &&
                    (order.status === 'completed' || order.status === 'refunded') && (
                      <div className="p-3 rounded-lg bg-[#F7F5F0] border border-[#0D0D0D]/20 text-xs text-[#3F3F46]">
                        <strong className="text-[#0D0D0D]">Resolution Note:</strong>{' '}
                        {order.resolutionNote}
                      </div>
                    )}

                  {/* Buyer Actions */}
                  {(canReleaseEarly || canDispute) && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-2">
                      {canReleaseEarly && (
                        <button
                          type="button"
                          onClick={() => setConfirmReleaseOrder(order)}
                          className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-extrabold bg-[#C8FF00] text-[#0D0D0D] border-[1.5px] border-[#0D0D0D] shadow-[2px_2px_0px_#0D0D0D] rounded-lg hover:bg-[#B9EE00] active:scale-[0.98] cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Confirm Item OK (Release Funds)</span>
                        </button>
                      )}
                      {canDispute && (
                        <button
                          type="button"
                          onClick={() => {
                            setDisputeOrder(order);
                            setDisputeReason('');
                          }}
                          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-rose-800 bg-white border-[1.5px] border-rose-700 rounded-lg hover:bg-rose-50 active:scale-[0.98] cursor-pointer"
                        >
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Report Issue / Dispute</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="px-4 sm:px-6 py-3.5 border-t border-[#0D0D0D]/15 bg-[#F7F5F0]/50 flex flex-wrap items-center justify-between gap-2 text-sm">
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
            );
          })}
        </div>
      )}

      {/* Confirm Early Escrow Release */}
      <ConfirmModal
        open={Boolean(confirmReleaseOrder)}
        title="Are you sure?"
        tone="success"
        confirmLabel="Yes, release funds"
        busy={releaseBusy}
        onCancel={() => setConfirmReleaseOrder(null)}
        onConfirm={() => void handleConfirmRelease()}
        message={
          confirmReleaseOrder ? (
            <>
              Confirm order{' '}
              <strong className="text-[#0D0D0D]">
                #{confirmReleaseOrder.id.slice(-8).toUpperCase()}
              </strong>{' '}
              is in good condition and release{' '}
              <strong className="text-[#0D0D0D] tabular-nums">
                {formatNaira(confirmReleaseOrder.totalAmount)}
              </strong>{' '}
              from escrow to the seller? This cannot be undone.
            </>
          ) : null
        }
      />

      {/* Open Dispute Modal */}
      {disputeOrder && (
        <div
          className="fixed inset-0 z-[100] bg-black/65 flex items-center justify-center p-4"
          onClick={() => {
            if (!disputeBusy) setDisputeOrder(null);
          }}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dispute-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#0D0D0D] rounded-xl p-5 sm:p-6 animate-vara-fade"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-300 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 id="dispute-modal-title" className="text-base font-extrabold text-[#0D0D0D]">
                  Report Issue / Dispute
                </h2>
                <p className="mt-1 text-xs text-[#525252]">
                  Order #{disputeOrder.id.slice(-8).toUpperCase()} · Escrow release will freeze
                  immediately while Vara Admin investigates.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitDispute} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="dispute-reason"
                  className="block text-xs font-bold text-[#0D0D0D] mb-1.5"
                >
                  What went wrong? *
                </label>
                <textarea
                  id="dispute-reason"
                  required
                  minLength={5}
                  maxLength={500}
                  rows={4}
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Describe the missing, damaged, or wrong item clearly..."
                  className="w-full p-3 text-sm border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={disputeBusy}
                  onClick={() => setDisputeOrder(null)}
                  className="min-h-[44px] px-4 py-2 text-sm font-bold bg-white text-[#0D0D0D] border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#F7F5F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={disputeBusy}
                  className="min-h-[44px] px-4 py-2 text-sm font-extrabold bg-rose-600 text-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                >
                  {disputeBusy ? 'Submitting...' : 'Open Dispute'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
