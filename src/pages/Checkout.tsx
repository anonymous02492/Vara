import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FlaskConical,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Store as StoreIcon,
  Truck,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { SafeImage } from '../components/SafeImage';
import { VerifiedStoreBadge } from '../components/VerifiedStoreBadge';
import { VerifyEmailScreen } from '../components/VerifyEmailScreen';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import { createEscrowTestOrder, getStoreById } from '../services/db';
import type { DeliveryOption } from '../types';
import { isStoreVerified } from '../utils/escrow';
import { formatNaira } from '../utils/format';

export function Checkout() {
  const { user, profile, isEmailVerified } = useAuth();
  const { groupedByStore, items, subtotal, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>('pickup');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verifiedStoreIds, setVerifiedStoreIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (profile?.phone && !phone) {
      setPhone(profile.phone);
    }
  }, [profile?.phone, phone]);

  // Fetch verification badge status for sellers in checkout
  useEffect(() => {
    const ids = groupedByStore.map((g) => g.storeId);
    if (ids.length === 0) return;
    let cancelled = false;
    void Promise.all(
      ids.map(async (id) => {
        try {
          const s = await getStoreById(id);
          return [id, isStoreVerified(s)] as const;
        } catch {
          return [id, false] as const;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      const map: Record<string, boolean> = {};
      for (const [id, verified] of entries) {
        map[id] = verified;
      }
      setVerifiedStoreIds(map);
    });
    return () => {
      cancelled = true;
    };
  }, [groupedByStore]);

  const deliveryFee = deliveryOption === 'campus_delivery' ? 1000 : 0;
  const grandTotal = subtotal + deliveryFee;

  if (user && !isEmailVerified) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F7F5F0] pb-28">
        <VerifyEmailScreen
          title="Verify Email to Checkout"
          subtitle="For buyer and seller safety, please verify your email address before placing an order."
        />
      </main>
    );
  }

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to place your order.', 'error');
      navigate('/auth', { state: { from: '/checkout' } });
      return;
    }

    const cleanPhone = phone.trim();
    if (cleanPhone.length < 5) {
      showToast('Please enter a valid contact phone number (at least 5 characters).', 'error');
      return;
    }

    if (items.length === 0) {
      showToast('Your cart is empty.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { order } = await createEscrowTestOrder({
        buyerId: user.uid,
        buyerName: profile?.name || user.displayName || 'Vara Buyer',
        buyerEmail: user.email || profile?.email || 'buyer@example.com',
        buyerPhone: cleanPhone,
        items: items.map((i) => ({
          productId: i.productId,
          storeId: i.storeId,
          storeName: i.storeName,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          imageUrl: i.imageUrl,
        })),
        deliveryOption,
        deliveryNote: deliveryNote.trim(),
      });
      clearCart();
      showToast(
        `Test-mode escrow order #${order.id.slice(-6).toUpperCase()} placed! View your private handoff PIN in Orders.`,
        'success'
      );
      navigate('/orders');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not complete your order.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 pb-28">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Add products or services from verified sellers before checking out."
          actionLabel="Browse Marketplace"
          actionTo="/"
        />
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-24">
      <Link
        to="/"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#0D0D0D] hover:underline mb-3"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Continue Shopping</span>
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D0D0D] tracking-tight">
            Escrow Checkout
          </h1>
          <p className="mt-1 text-sm text-[#525252]">
            Funds stay safely held in escrow until handoff PIN verification and inspection.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 border-[1.5px] border-amber-500 text-amber-950 text-xs font-extrabold">
          <FlaskConical className="w-3.5 h-3.5 shrink-0" />
          <span>Test Mode · No card charged</span>
        </span>
      </div>

      <form
        onSubmit={handleSubmitOrder}
        className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left: Items Grouped by Seller + Fulfillment */}
        <div className="lg:col-span-7 space-y-6">
          <section className="vara-surface rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[#0D0D0D]">Fulfillment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryOption('pickup')}
                className={`min-h-[68px] flex items-start gap-3 p-4 border-[1.5px] rounded-lg text-left transition-all cursor-pointer ${
                  deliveryOption === 'pickup'
                    ? 'border-[#0D0D0D] bg-[#C8FF00] shadow-[2px_2px_0px_#0D0D0D]'
                    : 'border-[#0D0D0D]/30 bg-white hover:border-[#0D0D0D]'
                }`}
              >
                <MapPin className="w-5 h-5 mt-0.5 shrink-0 text-[#0D0D0D]" />
                <div>
                  <p className="text-sm font-extrabold text-[#0D0D0D]">Seller Pickup</p>
                  <p className="text-xs font-medium text-[#0D0D0D]/80 mt-0.5">
                    Collect with 6-digit PIN · Free
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryOption('campus_delivery')}
                className={`min-h-[68px] flex items-start gap-3 p-4 border-[1.5px] rounded-lg text-left transition-all cursor-pointer ${
                  deliveryOption === 'campus_delivery'
                    ? 'border-[#0D0D0D] bg-[#C8FF00] shadow-[2px_2px_0px_#0D0D0D]'
                    : 'border-[#0D0D0D]/30 bg-white hover:border-[#0D0D0D]'
                }`}
              >
                <Truck className="w-5 h-5 mt-0.5 shrink-0 text-[#0D0D0D]" />
                <div>
                  <p className="text-sm font-extrabold text-[#0D0D0D]">Direct Delivery</p>
                  <p className="text-xs font-medium text-[#0D0D0D]/80 mt-0.5 tabular-nums">
                    Doorstep handoff · ₦1,000
                  </p>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-sm font-bold text-[#0D0D0D] mb-1.5"
                >
                  Phone Number *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 0803 123 4567"
                  className="w-full h-11 px-3 text-sm font-medium bg-white border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-note"
                  className="block text-sm font-bold text-[#0D0D0D] mb-1.5"
                >
                  {deliveryOption === 'campus_delivery'
                    ? 'Delivery Address / Landmark'
                    : 'Pickup Time / Note'}
                </label>
                <input
                  id="checkout-note"
                  type="text"
                  maxLength={280}
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  placeholder={
                    deliveryOption === 'campus_delivery'
                      ? 'e.g. 14 Admiralty Way, Flat 3'
                      : 'e.g. Picking up after 3:00 PM'
                  }
                  className="w-full h-11 px-3 text-sm font-medium bg-white border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
                />
              </div>
            </div>
          </section>

          <section className="vara-surface rounded-xl p-5 sm:p-6 space-y-6">
            <h2 className="text-base font-extrabold text-[#0D0D0D]">Order Items by Seller</h2>
            {groupedByStore.map((group) => (
              <div key={group.storeId} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#0D0D0D]/15">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0D0D0D] min-w-0 flex-wrap">
                    <StoreIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{group.storeName}</span>
                    {verifiedStoreIds[group.storeId] && <VerifiedStoreBadge compact />}
                  </span>
                  <span className="text-xs font-extrabold text-[#0D0D0D] tabular-nums shrink-0">
                    Subtotal {formatNaira(group.subtotal)}
                  </span>
                </div>
                <ul className="space-y-3">
                  {group.items.map((item) => (
                    <li key={item.productId} className="flex items-center gap-3">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-14 h-14 rounded-lg object-cover border-[1.5px] border-[#0D0D0D] bg-[#EAE6DC] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-[#0D0D0D] truncate">{item.name}</p>
                        <p className="text-xs text-[#525252] tabular-nums">
                          {item.quantity} × {formatNaira(item.price)}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-[#0D0D0D] tabular-nums shrink-0">
                        {formatNaira(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </div>

        {/* Right: Escrow Payment Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-[#0D0D0D] text-white border-[1.5px] border-[#0D0D0D] shadow-[5px_5px_0px_#C8FF00] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">Escrow Order Summary</h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold uppercase bg-amber-300 text-[#0D0D0D] rounded">
              Test Mode
            </span>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-[#D4D4D4]">
              <span>
                Items subtotal ({groupedByStore.length}{' '}
                {groupedByStore.length === 1 ? 'seller' : 'sellers'})
              </span>
              <span className="font-bold tabular-nums text-white">{formatNaira(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#D4D4D4]">
              <span>{deliveryOption === 'campus_delivery' ? 'Direct Delivery' : 'Seller Pickup'}</span>
              <span className="font-bold tabular-nums text-white">
                {deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)}
              </span>
            </div>
            <div className="pt-3 border-t border-white/15 flex justify-between items-baseline">
              <span className="text-base font-bold">Total Held in Escrow</span>
              <span className="text-2xl font-extrabold text-[#C8FF00] tabular-nums">
                {formatNaira(grandTotal)}
              </span>
            </div>
          </div>

          <div className="p-3.5 bg-white/10 border border-white/15 rounded-lg text-xs text-[#D4D4D4] leading-relaxed space-y-1.5">
            <p className="font-bold text-white inline-flex items-center gap-1.5">
              <LockKeyhole className="w-3.5 h-3.5 text-[#C8FF00]" />
              <span>How Vara Escrow works</span>
            </p>
            <p>
              1. Place order → unique private <strong>6-digit PIN &amp; QR</strong> generated.
            </p>
            <p>2. Vendor marks order ready → verify PIN at handoff.</p>
            <p>
              3. Inspect for <strong>48 hours</strong>, then release funds or report an issue.
            </p>
          </div>

          <div className="p-3 bg-amber-400/15 border border-amber-400/40 rounded-lg text-[11px] text-amber-100 leading-relaxed flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              <strong>Mock Payment Notice:</strong> This button simulates a successful Paystack
              escrow payment (<code>paymentMode: test_mock</code>) for end-to-end testing. No real
              money is charged.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="vara-btn-accent w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer tabular-nums"
          >
            <FlaskConical className="w-4 h-4 stroke-[2.4] shrink-0" />
            <span>
              {submitting
                ? 'Creating Escrow Order...'
                : `Simulate Paid Order (Test Mode) · ${formatNaira(grandTotal)}`}
            </span>
          </button>

          {!user && (
            <p className="text-xs text-center text-[#C8FF00] font-semibold">
              You will be prompted to sign in before finalizing this order.
            </p>
          )}
        </aside>
      </form>
    </main>
  );
}
