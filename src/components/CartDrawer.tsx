import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Store, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatNaira } from '../utils/format';
import { SafeImage } from './SafeImage';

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
  const navigate = useNavigate();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]"
      onClick={closeDrawer}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="w-full max-w-md h-full bg-white border-l border-slate-200 flex flex-col animate-vara-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Your Cart</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {itemCount} {itemCount === 1 ? 'item' : 'items'} across {groupedByStore.length}{' '}
              {groupedByStore.length === 1 ? 'store' : 'stores'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {itemCount > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium text-slate-500 hover:text-rose-700 px-2 py-1 cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={closeDrawer}
              className="p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {groupedByStore.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-base font-semibold text-slate-900">Your cart is empty</p>
              <p className="mt-1 text-sm text-slate-500 max-w-xs">
                Browse verified campus stores to add gadgets, skincare, or services.
              </p>
              <button
                type="button"
                onClick={closeDrawer}
                className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            groupedByStore.map((group) => (
              <section key={group.storeId} className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Store className="w-4 h-4 text-emerald-700" />
                    <span>{group.storeName}</span>
                  </div>
                  <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                    {formatNaira(group.subtotal)}
                  </span>
                </div>

                <ul className="space-y-3">
                  {group.items.map((item) => (
                    <li key={item.productId} className="flex gap-3">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-16 h-16 rounded-md object-cover bg-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-slate-900 leading-snug line-clamp-2">
                            {item.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center border border-slate-200 rounded-md">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              className="p-1 text-slate-600 hover:bg-slate-50 cursor-pointer"
                              aria-label={`Decrease quantity of ${item.name}`}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs font-medium text-slate-900 tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              disabled={item.quantity >= Math.max(1, item.stock || 99)}
                              className="p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                              aria-label={`Increase quantity of ${item.name}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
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
          <div className="px-6 py-5 border-t border-slate-200 bg-slate-50 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Grand Total</span>
              <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {formatNaira(subtotal)}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Pickup is free. Campus delivery (+₦1,000) can be selected at checkout.
            </p>
            <button
              type="button"
              onClick={() => {
                closeDrawer();
                navigate('/checkout');
              }}
              className="w-full py-3 px-5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
