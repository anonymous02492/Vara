import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, ShoppingBag, Store, Truck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import { createOrder } from '../services/db';
import type { DeliveryOption } from '../types';
import { formatNaira } from '../utils/format';

export function Checkout() {
  const { user, profile } = useAuth();
  const { groupedByStore, items, subtotal, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>('pickup');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const deliveryFee = deliveryOption === 'campus_delivery' ? 1000 : 0;
  const grandTotal = subtotal + deliveryFee;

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
      await createOrder({
        buyerId: user.uid,
        buyerName: profile?.name || user.displayName || 'Campus Buyer',
        buyerEmail: user.email || profile?.email || 'buyer@campus.edu.ng',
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
        paymentStatus: 'paid_simulated',
      });
      clearCart();
      showToast('Payment simulated! Order placed successfully.', 'success');
      navigate('/orders');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not complete your order.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-slate-100 text-slate-400 mb-4">
          <ShoppingBag className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-slate-500">
          Add items from campus stores before heading to checkout.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Browse Marketplace</span>
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Continue Shopping</span>
      </Link>

      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Checkout</h1>
      <p className="mt-1 text-sm text-slate-500">
        Review your order grouped by campus store and choose pickup or delivery.
      </p>

      <form
        onSubmit={handleSubmitOrder}
        className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Items Grouped by Store + Fulfillment */}
        <div className="lg:col-span-7 space-y-6">
          {/* Fulfillment Toggle */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Fulfillment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryOption('pickup')}
                className={`flex items-start gap-3 p-4 border rounded-lg text-left transition-colors cursor-pointer ${
                  deliveryOption === 'pickup'
                    ? 'border-emerald-700 bg-emerald-50/60'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <MapPin
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    deliveryOption === 'pickup' ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Store Pickup</p>
                  <p className="text-xs text-slate-500 mt-0.5">Collect at vendor counter · Free</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryOption('campus_delivery')}
                className={`flex items-start gap-3 p-4 border rounded-lg text-left transition-colors cursor-pointer ${
                  deliveryOption === 'campus_delivery'
                    ? 'border-emerald-700 bg-emerald-50/60'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Truck
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    deliveryOption === 'campus_delivery' ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Campus Delivery</p>
                  <p className="text-xs text-slate-500 mt-0.5">Hostel or faculty drop · ₦1,000</p>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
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
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-note"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {deliveryOption === 'campus_delivery'
                    ? 'Hostel / Building & Room'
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
                      ? 'e.g. Moremi Hall, Room 214'
                      : 'e.g. Picking up after 3:00 PM'
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:border-emerald-700 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Items Grouped by Store */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <h2 className="text-base font-semibold text-slate-900">Order Items by Store</h2>
            {groupedByStore.map((group) => (
              <div key={group.storeId} className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Store className="w-4 h-4 text-emerald-700" />
                    {group.storeName}
                  </span>
                  <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                    Subtotal {formatNaira(group.subtotal)}
                  </span>
                </div>
                <ul className="space-y-3">
                  {group.items.map((item) => (
                    <li key={item.productId} className="flex items-center gap-3">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-14 h-14 rounded-md object-cover bg-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {item.quantity} × {formatNaira(item.price)}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatNaira(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </div>

        {/* Right: Payment Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">Order Summary</h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Items subtotal ({groupedByStore.length} {groupedByStore.length === 1 ? 'store' : 'stores'})</span>
              <span className="font-mono tabular-nums text-slate-900">{formatNaira(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{deliveryOption === 'campus_delivery' ? 'Campus Delivery' : 'Store Pickup'}</span>
              <span className="font-mono tabular-nums text-slate-900">
                {deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)}
              </span>
            </div>
            <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
              <span className="text-base font-semibold text-slate-900">Total Due</span>
              <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                {formatNaira(grandTotal)}
              </span>
            </div>
          </div>

          <div className="p-3.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed">
            This blueprint simulates payment confirmation so you can test the full buyer-to-vendor
            order lifecycle without charging a real card.
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {submitting ? 'Placing Order...' : `Simulate Payment Success · ${formatNaira(grandTotal)}`}
            </span>
          </button>

          {!user && (
            <p className="text-xs text-center text-amber-800">
              You will be asked to sign in before finalizing this order.
            </p>
          )}
        </aside>
      </form>
    </main>
  );
}
