import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import type { CartItem } from '../types';
import { formatNaira } from '../utils/format';
import { SafeImage } from './SafeImage';

type PendingDelete =
  | {
      type: 'single';
      itemId: string;
      name: string;
      imageUrl?: string;
      price: number;
      quantity: number;
    }
  | { type: 'selected'; ids: string[] }
  | { type: 'all' }
  | null;

export function CartDrawer() {
  const {
    items,
    groupedByStore,
    itemCount,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    removeItems,
    clearCart,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [selectedCartIds, setSelectedCartIds] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  // Keep selectedCartIds strictly in sync with items currently in the cart
  useEffect(() => {
    const validIds = new Set(items.map((i) => i.productId));
    setSelectedCartIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [items]);

  // Reset confirmation modal when the drawer closes
  useEffect(() => {
    if (!isDrawerOpen) {
      setPendingDelete(null);
    }
  }, [isDrawerOpen]);

  // Default focus on Cancel whenever the confirmation popup opens
  useEffect(() => {
    if (!pendingDelete) return;
    const raf = window.requestAnimationFrame(() => {
      cancelBtnRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pendingDelete]);

  // Escape & focus trap handling
  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (pendingDelete) {
          setPendingDelete(null);
        } else {
          closeDrawer();
        }
        return;
      }

      if (pendingDelete && e.key === 'Tab') {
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
  }, [isDrawerOpen, pendingDelete, closeDrawer]);

  const allProductIds = useMemo(() => items.map((i) => i.productId), [items]);
  const selectedSet = useMemo(() => new Set(selectedCartIds), [selectedCartIds]);
  const allSelected =
    allProductIds.length > 0 && selectedCartIds.length === allProductIds.length;
  const someSelected = selectedCartIds.length > 0 && !allSelected;

  const toggleSelectItem = (productId: string) => {
    setSelectedCartIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedCartIds([]);
    } else {
      setSelectedCartIds(allProductIds);
    }
  };

  // Every destructive trigger ONLY sets pendingDelete (zero direct deletion anywhere here)
  const requestRemoveSingle = (item: CartItem) => {
    setPendingDelete({
      type: 'single',
      itemId: item.productId,
      name: item.name,
      imageUrl: item.imageUrl,
      price: item.price,
      quantity: item.quantity,
    });
  };

  const handleDecrement = (item: CartItem) => {
    if (item.quantity <= 1) {
      requestRemoveSingle(item);
      return;
    }
    updateQuantity(item.productId, item.quantity - 1);
  };

  const requestRemoveSelected = () => {
    if (selectedCartIds.length === 0) return;
    setPendingDelete({ type: 'selected', ids: [...selectedCartIds] });
  };

  const requestClearAll = () => {
    if (items.length === 0) return;
    setPendingDelete({ type: 'all' });
  };

  // ONLY handler allowed to mutate cart state & localStorage for deletions
  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.type === 'single') {
      removeItem(pendingDelete.itemId);
      setSelectedCartIds((prev) => prev.filter((id) => id !== pendingDelete.itemId));
      setPendingDelete(null);
      showToast('Item removed from cart', 'info');
      return;
    }
    if (pendingDelete.type === 'selected') {
      const count = pendingDelete.ids.length;
      removeItems(pendingDelete.ids);
      setSelectedCartIds([]);
      setPendingDelete(null);
      showToast(`Removed ${count} ${count === 1 ? 'item' : 'items'} from cart`, 'info');
      return;
    }
    clearCart();
    setSelectedCartIds([]);
    setPendingDelete(null);
    showToast('Cart cleared', 'info');
  };

  if (!isDrawerOpen) return null;

  const confirmationModal =
    pendingDelete && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
            onClick={() => setPendingDelete(null)}
            role="presentation"
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="cart-confirm-title"
              aria-describedby="cart-confirm-desc"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#0D0D0D] rounded-xl p-5 animate-vara-fade"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="cart-confirm-title"
                    className="text-base font-extrabold text-[#0D0D0D] leading-snug"
                  >
                    Are you sure?
                  </h3>
                  <p id="cart-confirm-desc" className="mt-1 text-xs sm:text-sm text-[#525252]">
                    {pendingDelete.type === 'single' ? (
                      <>
                        Do you want to remove{' '}
                        <strong className="text-[#0D0D0D]">{pendingDelete.name}</strong> from your
                        cart?
                      </>
                    ) : pendingDelete.type === 'selected' ? (
                      <>
                        Do you want to remove{' '}
                        <strong className="text-[#0D0D0D]">
                          {pendingDelete.ids.length} selected{' '}
                          {pendingDelete.ids.length === 1 ? 'item' : 'items'}
                        </strong>
                        ?
                      </>
                    ) : (
                      'Do you want to clear your entire cart?'
                    )}
                  </p>
                </div>
              </div>

              {pendingDelete.type === 'single' && (
                <div className="mt-4 p-2.5 bg-[#F7F5F0] border border-[#0D0D0D]/15 rounded-lg flex items-center gap-3">
                  <SafeImage
                    src={pendingDelete.imageUrl}
                    alt={pendingDelete.name}
                    className="w-12 h-12 rounded-md object-cover border border-[#0D0D0D]/25 bg-[#EAE6DC] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-[#0D0D0D] truncate">
                      {pendingDelete.name}
                    </p>
                    <p className="text-xs text-[#525252] tabular-nums">
                      {formatNaira(pendingDelete.price)}
                      {pendingDelete.quantity > 1 ? ` × ${pendingDelete.quantity}` : ''}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  ref={cancelBtnRef}
                  type="button"
                  onClick={() => setPendingDelete(null)}
                  className="min-h-[40px] px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#F7F5F0] transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                >
                  Cancel
                </button>
                <button
                  ref={confirmBtnRef}
                  type="button"
                  onClick={handleConfirmDelete}
                  className="min-h-[40px] px-4 py-2 text-sm font-extrabold text-white bg-red-600 border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-red-700 transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                >
                  Yes, remove
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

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
          <div className="px-5 py-4 bg-white border-b-[1.5px] border-[#0D0D0D] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0D0D0D] tracking-tight">Your Cart</h2>
              <p className="text-xs font-medium text-[#525252] tabular-nums">
                {itemCount} {itemCount === 1 ? 'item' : 'items'} from {groupedByStore.length}{' '}
                {groupedByStore.length === 1 ? 'seller' : 'sellers'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {itemCount > 0 && (
                <button
                  type="button"
                  onClick={requestClearAll}
                  className="text-xs font-bold text-[#525252] hover:text-red-600 px-2 py-1 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  Clear cart
                </button>
              )}
              <button
                type="button"
                onClick={closeDrawer}
                className="p-2 text-[#0D0D0D] border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#C8FF00] transition-all active:scale-[0.98] cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* Select All Bar */}
          {items.length > 0 && (
            <div className="px-5 py-2.5 bg-[#FAF8F3] border-b border-[#0D0D0D]/15 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="inline-flex items-center gap-2.5 text-xs font-bold text-[#0D0D0D] transition-all active:scale-[0.98] cursor-pointer"
                aria-pressed={allSelected}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center border-[1.5px] transition-all duration-150 ease-out ${
                    allSelected
                      ? 'bg-emerald-500 border-emerald-700 text-white animate-vara-pop'
                      : someSelected
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-700'
                      : 'bg-white border-[#0D0D0D]/35 text-transparent'
                  }`}
                >
                  {allSelected ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  ) : someSelected ? (
                    <Minus className="w-3 h-3 stroke-[3]" />
                  ) : null}
                </span>
                <span>Select all</span>
              </button>

              <span className="text-xs font-medium text-[#525252] tabular-nums">
                {selectedCartIds.length} of {items.length} selected
              </span>
            </div>
          )}

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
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
                  className="vara-btn-accent mt-6 px-5 py-2.5 text-sm font-bold rounded-lg active:scale-[0.98] cursor-pointer"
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
                    {group.items.map((item) => {
                      const isSelected = selectedSet.has(item.productId);
                      return (
                        <li
                          key={item.productId}
                          className={`p-2.5 -mx-1 rounded-xl flex items-start gap-2.5 border-[1.5px] transition-all duration-150 ease-out active:scale-[0.98] ${
                            isSelected
                              ? 'border-emerald-500 ring-2 ring-emerald-500 bg-emerald-500/10 scale-[1.01] shadow-md shadow-emerald-500/15'
                              : 'border-[#0D0D0D]/15 bg-white hover:border-[#0D0D0D]/35'
                          }`}
                        >
                          {/* Checkbox */}
                          <button
                            type="button"
                            onClick={() => toggleSelectItem(item.productId)}
                            aria-label={`${isSelected ? 'Deselect' : 'Select'} ${item.name}`}
                            aria-pressed={isSelected}
                            className={`mt-1 w-5 h-5 rounded-md flex items-center justify-center border-[1.5px] shrink-0 transition-all duration-150 ease-out active:scale-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                              isSelected
                                ? 'bg-emerald-500 border-emerald-700 text-white animate-vara-pop'
                                : 'bg-white border-[#0D0D0D]/30 text-transparent hover:border-emerald-500'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </button>

                          <SafeImage
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-14 h-14 rounded-lg object-cover border-[1.5px] border-[#0D0D0D]/25 bg-[#EAE6DC] shrink-0"
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-bold text-[#0D0D0D] leading-snug line-clamp-2">
                                {item.name}
                              </p>
                              <button
                                type="button"
                                onClick={() => requestRemoveSingle(item)}
                                className="p-1 text-[#737373] hover:text-red-600 transition-all active:scale-90 cursor-pointer shrink-0"
                                aria-label={`Remove ${item.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-2">
                              <div className="inline-flex items-center border-[1.5px] border-[#0D0D0D] rounded-md bg-white overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => handleDecrement(item)}
                                  className="p-1 text-[#0D0D0D] hover:bg-[#F7F5F0] active:scale-90 transition-transform cursor-pointer"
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
                                  className="p-1 text-[#0D0D0D] hover:bg-[#F7F5F0] disabled:opacity-40 active:scale-90 transition-transform cursor-pointer"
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
                      );
                    })}
                  </ul>
                </section>
              ))
            )}
          </div>

          {/* Sticky Bulk-Selection Action Bar */}
          {selectedCartIds.length > 0 && (
            <div className="px-4 py-3 bg-[#0D0D0D] text-white border-t-[1.5px] border-[#0D0D0D] flex items-center justify-between gap-2 animate-vara-fade">
              <span className="text-xs font-extrabold tabular-nums whitespace-nowrap">
                {selectedCartIds.length} selected
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCartIds([])}
                  className="px-2.5 py-1.5 text-xs font-bold text-[#D4D4D4] hover:text-white transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  Clear selection
                </button>
                <button
                  type="button"
                  onClick={requestRemoveSelected}
                  className="px-3 py-1.5 text-xs font-extrabold text-white bg-red-600 border border-white/25 rounded-lg hover:bg-red-700 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  Remove selected
                </button>
              </div>
            </div>
          )}

          {/* Footer */}
          {groupedByStore.length > 0 && (
            <div className="px-5 py-4 border-t-[1.5px] border-[#0D0D0D] bg-white space-y-3">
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
                className="vara-btn-accent w-full py-3 px-5 text-sm font-extrabold rounded-lg active:scale-[0.98] cursor-pointer"
              >
                Proceed to Checkout
              </button>
            </div>
          )}
        </div>
      </div>

      {confirmationModal}
    </>
  );
}
