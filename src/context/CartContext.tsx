import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartItem, Product } from '../types';

const CART_STORAGE_KEY = 'vara_cart_v1';

export interface StoreCartGroup {
  storeId: string;
  storeName: string;
  items: CartItem[];
  subtotal: number;
}

interface CartContextValue {
  items: CartItem[];
  groupedByStore: StoreCartGroup[];
  itemCount: number;
  subtotal: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  addItem: (product: Product, quantity?: number) => void;
  addItems: (products: Product[]) => void;
  removeItem: (productId: string) => void;
  removeItems: (productIds: string[]) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  unavailableProductIds: string[];
  syncWithLiveProducts: (liveProducts: Product[]) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is CartItem =>
        i &&
        typeof i.productId === 'string' &&
        typeof i.storeId === 'string' &&
        typeof i.price === 'number' &&
        typeof i.quantity === 'number' &&
        i.quantity > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [availableCatalogIds, setAvailableCatalogIds] = useState<Set<string> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((v) => !v), []);

  const addItem = useCallback((product: Product, quantity = 1) => {
    const qty = Math.max(1, Math.round(quantity));
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        const next = [...prev];
        const existing = next[idx];
        const maxQty = Math.max(1, product.stock || 99);
        next[idx] = {
          ...existing,
          price: product.price,
          stock: product.stock,
          quantity: Math.min(maxQty, existing.quantity + qty),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          storeId: product.storeId,
          storeName: product.storeName,
          name: product.name,
          price: product.price,
          quantity: Math.min(Math.max(1, product.stock || 99), qty),
          stock: product.stock,
          imageUrl: product.imageUrl,
          category: product.category,
        },
      ];
    });
  }, []);

  const addItems = useCallback((products: Product[]) => {
    const valid = products.filter((p) => p.isAvailable && p.stock > 0);
    if (valid.length === 0) return;
    setItems((prev) => {
      const next = [...prev];
      for (const product of valid) {
        const idx = next.findIndex((i) => i.productId === product.id);
        const maxQty = Math.max(1, product.stock || 99);
        if (idx >= 0) {
          const existing = next[idx];
          next[idx] = {
            ...existing,
            price: product.price,
            stock: product.stock,
            quantity: Math.min(maxQty, existing.quantity + 1),
          };
        } else {
          next.push({
            productId: product.id,
            storeId: product.storeId,
            storeName: product.storeName,
            name: product.name,
            price: product.price,
            quantity: 1,
            stock: product.stock,
            imageUrl: product.imageUrl,
            category: product.category,
          });
        }
      }
      return next;
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const removeItems = useCallback((productIds: string[]) => {
    const idSet = new Set(productIds);
    setItems((prev) => prev.filter((i) => !idSet.has(i.productId)));
  }, []);

  // Clamp at minimum 1 so quantity decrement never silently deletes without confirmation
  const updateQuantity = useCallback((productId: string, quantity: number) => {
    const safeQty = Math.max(1, Math.round(quantity));
    setItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const maxQty = Math.max(1, item.stock || 99);
        return { ...item, quantity: Math.min(maxQty, safeQty) };
      })
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  // Reconcile local cart against live Firestore catalog without silently deleting items
  const syncWithLiveProducts = useCallback((liveProducts: Product[]) => {
    const liveMap = new Map(liveProducts.map((p) => [p.id, p]));
    const nextAvailable = new Set<string>();
    for (const p of liveProducts) {
      if (p.isAvailable && p.stock > 0) {
        nextAvailable.add(p.id);
      }
    }
    setAvailableCatalogIds(nextAvailable);
    setItems((prev) => {
      let changed = false;
      const nextItems = prev.map((item) => {
        const live = liveMap.get(item.productId);
        if (!live || !live.isAvailable || live.stock <= 0) {
          return item;
        }
        const clampedQty = Math.min(item.quantity, Math.max(1, live.stock));
        if (
          live.price !== item.price ||
          live.stock !== item.stock ||
          live.name !== item.name ||
          live.imageUrl !== item.imageUrl ||
          clampedQty !== item.quantity
        ) {
          changed = true;
          return {
            ...item,
            name: live.name,
            price: live.price,
            stock: live.stock,
            imageUrl: live.imageUrl,
            quantity: clampedQty,
          };
        }
        return item;
      });
      return changed ? nextItems : prev;
    });
  }, []);

  const unavailableProductIds = useMemo(() => {
    if (!availableCatalogIds) return [];
    return items
      .filter((item) => !availableCatalogIds.has(item.productId))
      .map((item) => item.productId);
  }, [items, availableCatalogIds]);

  const groupedByStore = useMemo<StoreCartGroup[]>(() => {
    const map = new Map<string, StoreCartGroup>();
    for (const item of items) {
      const group = map.get(item.storeId);
      if (group) {
        group.items.push(item);
        group.subtotal += item.price * item.quantity;
      } else {
        map.set(item.storeId, {
          storeId: item.storeId,
          storeName: item.storeName,
          items: [item],
          subtotal: item.price * item.quantity,
        });
      }
    }
    return Array.from(map.values());
  }, [items]);

  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        groupedByStore,
        itemCount,
        subtotal,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        toggleDrawer,
        addItem,
        addItems,
        removeItem,
        removeItems,
        updateQuantity,
        clearCart,
        unavailableProductIds,
        syncWithLiveProducts,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
