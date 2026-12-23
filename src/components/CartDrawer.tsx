import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Minus, Plus, ShoppingBag, Store, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import type { CartItem } from '../types';
import { formatNaira } from '../utils/format';
import { SafeImage } from './SafeImage';

type PendingCartAction =
  | { type: 'remove'; item: CartItem }
  | { type: 'clear' }
  | null;

export function CartDrawer() {
  const {
    groupedByStore,
    itemCount,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [pendingAction, setPendingAction] = useState<PendingCartAction>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  // Reset pending confirmation whenever the drawer closes
  useEffect(() => {
    if (!isDrawerOpen) {
      setPendingAction(null);
    }
  }, [isDrawerOpen]);

  // Move focus to Cancel by default when confirmation dialog opens (prevents accidental Enter delete)
  useEffect(() => {
    if (!pendingAction) return;
    const raf = window.requestAnimationFrame(() => {
      cancelBtnRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pendingAction]);

  // Escape & focus trap handling
  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (pendingAction) {
          setPendingAction(null);
        } else {
          closeDrawer();
        }
        return;
      }

      if (pendingAction && e.key === 'Tab') {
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
    return () => window.removeEventListener('keydown', onKey);
  }, [isDrawerOpen, pendingAction, closeDrawer]);

  const handleDecrement = (item: CartItem) => {
    if (item.quantity <= 1) {
      setPendingAction({ type: 'remove', item });
      return;
    }
    updateQuantity(item.productId, item.quantity - 1);
  };

  const handleConfirmAction = () => {
    if (!pendingAction) return;
    if (pendingAction.type === 'remove') {
      removeItem(pendingAction.item.productId);
      setPendingAction(null);
      showToast('Item removed from cart', 'info');
      return;
    }
    clearCart();
    setPendingAction(null);
    showToast('Cart cleared', 'info');
  };

  if (!isDrawerOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex justify-end bg-[#0D0D0D]/55 backdrop-blur-[1px]"
        onClick={closeDrawer}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
      >
        <div
          className="w-full max-w-md h-full bg-[#F7F5F0] border-l-[1.5px] border-[#0D0D0D] flex flex-col animate-vara-drawer"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-5 py-4 bg-white border-b-[1.5px] border-[#0D0D0D] flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#0D0D0D] tracking-tight">Your Cart</h2>
              <p className="text-xs font-medium text-[#525252] tabular-nums">
                {itemCount} {itemCount === 1 ? 'item' : 'items'} from {groupedByStore.length}{' '}
                {groupedByStore.length === 1 ? 'seller' : 'sellers'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {itemCount > 0 && (
                <button
                  type="button"
                  onClick={() => setPendingAction({ type: 'clear' })}
                  className="text-xs font-bold text-[#525252] hover:text-rose-700 px-2 py-1 cursor-pointer whitespace-nowrap"
                >
                  Clear cart
                </button>
              )}
              <button
                type="button"
                onClick={closeDrawer}
                className="p-2 text-[#0D0D0D] border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#C8FF00] cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
            {groupedByStore.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-14 h-14 rounded-xl bg-white border-[1.5px] border-[#0D0D0D] shadow-[3px_3px_0px_#0D0D0D] text-[#0D0D0D] flex items-center justify-center mb-4">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <p className="text-base font-extrabold text-[#0D0D0D]">Your cart is empty</p>
                <p className="mt-1 text-sm text-[#525252] max-w-xs">
                  Add products or services from verified sellers and checkout in one go.
                </p>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="vara-btn-accent mt-6 px-5 py-2.5 text-sm font-bold rounded-lg cursor-pointer"
                >
                  Explore Marketplace
                </button>
              </div>
            ) : (
              groupedByStore.map((group) => (
                <section
                  key={group.storeId}
                  className="bg-white border-[1.5px] border-[#0D0D0D] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#0D0D0D]/15">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0D0D0D]">
                      <Store className="w-4 h-4" />
                      <span>{group.storeName}</span>
                    </div>
                    <span className="text-xs font-extrabold text-[#0D0D0D] tabular-nums">
                      {formatNaira(group.subtotal)}
                    </span>
                  </div>

                  <ul className="space-y-3">
                    {group.items.map((item) => (
                      <li key={item.productId} className="flex gap-3">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-16 h-16 rounded-lg object-cover border-[1.5px] border-[#0D0D0D] bg-[#EAE6DC] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-bold text-[#0D0D0D] leading-snug line-clamp-2">
                              {item.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => setPendingAction({ type: 'remove', item })}
                              className="p-1 text-[#737373] hover:text-rose-700 cursor-pointer shrink-0"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center border-[1.5px] border-[#0D0D0D] rounded-md bg-white overflow-hidden">
                              <button
                                type="button"
                                onClick={() => handleDecrement(item)}
                                className="p-1 text-[#0D0D0D] hover:bg-[#F7F5F0] cursor-pointer"
                                aria-label={`Decrease quantity of ${item.name}`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-7 text-center text-xs font-bold text-[#0D0D0D] tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                                disabled={item.quantity >= Math.max(1, item.stock || 99)}
                                className="p-1 text-[#0D0D0D] hover:bg-[#F7F5F0] disabled:opacity-40 cursor-pointer"
                                aria-label={`Increase quantity of ${item.name}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="text-sm font-extrabold text-[#0D0D0D] tabular-nums">
                              {formatNaira(item.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>

          {/* Footer */}
          {groupedByStore.length > 0 && (
            <div className="px-5 py-5 border-t-[1.5px] border-[#0D0D0D] bg-white space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#525252]">Grand Total</span>
                <span className="text-xl font-extrabold text-[#0D0D0D] tabular-nums">
                  {formatNaira(subtotal)}
                </span>
              </div>
              <p className="text-xs text-[#525252]">
                Pickup is free. Delivery (+₦1,000) can be selected at checkout.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/checkout');
                }}
                className="vara-btn-accent w-full py-3 px-5 text-sm font-extrabold rounded-lg cursor-pointer"
              >
                Proceed to Checkout
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation AlertDialog (above drawer, bottom nav, and holiday canvas) */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0D0D]/65"
          onClick={() => setPendingAction(null)}
          role="presentation"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cart-confirm-title"
            aria-describedby="cart-confirm-desc"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white border-[1.5px] border-[#0D0D0D] shadow-[5px_5px_0px_#0D0D0D] rounded-xl p-5 animate-vara-fade"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3
                  id="cart-confirm-title"
                  className="text-base font-extrabold text-[#0D0D0D] leading-snug"
                >
                  {pendingAction.type === 'remove'
                    ? 'Remove item from cart?'
                    : 'Clear entire cart?'}
                </h3>
                <p id="cart-confirm-desc" className="mt-1 text-xs sm:text-sm text-[#525252]">
                  {pendingAction.type === 'remove'
                    ? 'Are you sure you want to remove this item?'
                    : `This will remove all ${itemCount} ${
                        itemCount === 1 ? 'item' : 'items'
                      } from ${groupedByStore.length} ${
                        groupedByStore.length === 1 ? 'seller' : 'sellers'
                      }.`}
                </p>
              </div>
            </div>

            {pendingAction.type === 'remove' && (
              <div className="mt-4 p-2.5 bg-[#F7F5F0] border border-[#0D0D0D]/15 rounded-lg flex items-center gap-3">
                <SafeImage
                  src={pendingAction.item.imageUrl}
                  alt={pendingAction.item.name}
                  className="w-12 h-12 rounded-md object-cover border border-[#0D0D0D]/25 bg-[#EAE6DC] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-[#0D0D0D] truncate">
                    {pendingAction.item.name}
                  </p>
                  <p className="text-xs text-[#525252] tabular-nums">
                    {formatNaira(pendingAction.item.price)}
                    {pendingAction.item.quantity > 1
                      ? ` × ${pendingAction.item.quantity}`
                      : ''}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                ref={cancelBtnRef}
                type="button"
                onClick={() => setPendingAction(null)}
                className="min-h-[40px] px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#F7F5F0] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
              >
                Cancel
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                onClick={handleConfirmAction}
                className="min-h-[40px] px-4 py-2 text-sm font-extrabold text-white bg-rose-700 border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-rose-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
              >
                {pendingAction.type === 'remove' ? 'Remove' : 'Clear cart'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
