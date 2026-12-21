import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  DeliveryOption,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Store,
  StoreCategory,
  UserProfile,
  UserRole,
} from '../types';
import { generateId, slugify } from '../utils/format';
import { buildSeedOrders, SEED_PRODUCTS, SEED_STORES } from '../utils/seedData';

function assertDb() {
  if (!db) {
    throw new Error('Firebase is not configured. Check your Firebase setup or environment variables.');
  }
}

function sortByCreatedDesc<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const toMs = (val: unknown) => {
      if (!val) return 0;
      if (typeof val === 'object' && val !== null && 'seconds' in val) {
        return ((val as { seconds: number }).seconds || 0) * 1000;
      }
      const parsed = Date.parse(String(val));
      return Number.isNaN(parsed) ? 0 : parsed;
    };
    return toMs(b.createdAt) - toMs(a.createdAt);
  });
}

// ------------------------------------------------------------------
// Users
// ------------------------------------------------------------------
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  assertDb();
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(input: {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role?: UserRole;
  storeId?: string | null;
}): Promise<UserProfile> {
  assertDb();
  const path = `users/${input.uid}`;
  const isBootstrappedAdmin = input.email.toLowerCase() === 'iadebiyi92@gmail.com';
  const payload = {
    uid: input.uid,
    name: (input.name || 'Campus Shopper').trim().slice(0, 120),
    email: input.email.trim().slice(0, 200),
    role: (isBootstrappedAdmin ? 'admin' : input.role || 'buyer') as UserRole,
    storeId: input.storeId ?? null,
    phone: (input.phone || '').trim().slice(0, 30),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', input.uid), payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserRoleAdmin(uid: string, role: UserRole, storeId: string | null): Promise<void> {
  assertDb();
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), { role, storeId });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserContact(uid: string, name: string, phone: string): Promise<void> {
  assertDb();
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: name.trim().slice(0, 120),
      phone: phone.trim().slice(0, 30),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ------------------------------------------------------------------
// Stores
// ------------------------------------------------------------------
export async function listApprovedStores(): Promise<Store[]> {
  assertDb();
  const path = 'stores';
  try {
    const q = query(collection(db, path), where('isApproved', '==', true), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Store), id: d.id })));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllStoresAdmin(): Promise<Store[]> {
  assertDb();
  const path = 'stores';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Store), id: d.id })));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getStoreById(storeId: string): Promise<Store | null> {
  assertDb();
  const path = `stores/${storeId}`;
  try {
    const snap = await getDoc(doc(db, 'stores', storeId));
    if (!snap.exists()) return null;
    return { ...(snap.data() as Store), id: snap.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function toggleStoreApproval(storeId: string, isApproved: boolean): Promise<void> {
  assertDb();
  const path = `stores/${storeId}`;
  try {
    await updateDoc(doc(db, 'stores', storeId), { isApproved });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleStoreOpen(storeId: string, isOpen: boolean): Promise<void> {
  assertDb();
  const path = `stores/${storeId}`;
  try {
    await updateDoc(doc(db, 'stores', storeId), { isOpen });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createStore(input: {
  ownerId: string;
  name: string;
  category: StoreCategory;
  description: string;
  location: string;
  logoUrl: string;
  bannerUrl: string;
  isApproved?: boolean;
}): Promise<Store> {
  assertDb();
  const id = generateId('store');
  const path = `stores/${id}`;
  const slug = slugify(input.name) || id;
  const payload = {
    id,
    ownerId: input.ownerId,
    name: input.name.trim().slice(0, 100),
    slug,
    category: input.category,
    description: input.description.trim().slice(0, 500),
    location: input.location.trim().slice(0, 160),
    isApproved: Boolean(input.isApproved ?? false),
    isOpen: true,
    logoUrl: input.logoUrl.slice(0, 500),
    bannerUrl: input.bannerUrl.slice(0, 500),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'stores', id), payload);
    return { ...payload, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ------------------------------------------------------------------
// Products
// ------------------------------------------------------------------
export async function listProducts(maxItems = 100): Promise<Product[]> {
  assertDb();
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(maxItems));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id })));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listProductsByStore(storeId: string): Promise<Product[]> {
  assertDb();
  const path = 'products';
  try {
    const q = query(collection(db, path), where('storeId', '==', storeId), limit(100));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id })));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createProduct(input: {
  storeId: string;
  storeName: string;
  name: string;
  description: string;
  price: number;
  category: StoreCategory;
  stock: number;
  imageUrl: string;
  isAvailable: boolean;
}): Promise<Product> {
  assertDb();
  const id = generateId('prod');
  const path = `products/${id}`;
  const payload = {
    id,
    storeId: input.storeId,
    storeName: input.storeName.trim().slice(0, 100),
    name: input.name.trim().slice(0, 120),
    description: input.description.trim().slice(0, 600),
    price: Math.max(1, Number(input.price) || 0),
    category: input.category,
    stock: Math.max(0, Math.round(Number(input.stock) || 0)),
    imageUrl: input.imageUrl.trim().slice(0, 500),
    isAvailable: Boolean(input.isAvailable),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'products', id), payload);
    return { ...payload, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  productId: string,
  updates: {
    name: string;
    storeName?: string;
    description: string;
    price: number;
    category: StoreCategory;
    stock: number;
    imageUrl: string;
    isAvailable: boolean;
  }
): Promise<void> {
  assertDb();
  const path = `products/${productId}`;
  const payload: Record<string, unknown> = {
    name: updates.name.trim().slice(0, 120),
    description: updates.description.trim().slice(0, 600),
    price: Math.max(1, Number(updates.price) || 0),
    category: updates.category,
    stock: Math.max(0, Math.round(Number(updates.stock) || 0)),
    imageUrl: updates.imageUrl.trim().slice(0, 500),
    isAvailable: Boolean(updates.isAvailable),
  };
  if (updates.storeName) {
    payload.storeName = updates.storeName.trim().slice(0, 100);
  }

  try {
    await updateDoc(doc(db, 'products', productId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  assertDb();
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Orders
// ------------------------------------------------------------------
export async function createOrder(input: {
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  items: OrderItem[];
  deliveryOption: DeliveryOption;
  deliveryNote: string;
  paymentStatus?: 'paid_simulated' | 'pending';
}): Promise<Order> {
  assertDb();
  const id = generateId('ord');
  const path = `orders/${id}`;
  const safeItems = input.items.slice(0, 25).map((item) => ({
    productId: item.productId,
    storeId: item.storeId,
    storeName: item.storeName.slice(0, 100),
    name: item.name.slice(0, 120),
    price: Number(item.price),
    quantity: Math.max(1, Math.round(item.quantity)),
    imageUrl: item.imageUrl.slice(0, 500),
  }));
  const storeIds = Array.from(new Set(safeItems.map((i) => i.storeId))).slice(0, 10);
  const deliveryFee = input.deliveryOption === 'campus_delivery' ? 1000 : 0;
  const itemsSubtotal = safeItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalAmount = itemsSubtotal + deliveryFee;

  const payload = {
    id,
    buyerId: input.buyerId,
    buyerName: (input.buyerName || 'Campus Buyer').trim().slice(0, 120),
    buyerEmail: input.buyerEmail.trim().slice(0, 200),
    buyerPhone: input.buyerPhone.trim().slice(0, 30),
    items: safeItems,
    storeIds,
    totalAmount,
    deliveryOption: input.deliveryOption,
    deliveryNote: input.deliveryNote.trim().slice(0, 300),
    paymentStatus: input.paymentStatus ?? 'paid_simulated',
    status: 'pending' as OrderStatus,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', id), payload);
    return { ...payload, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listOrdersByBuyer(buyerId: string): Promise<Order[]> {
  assertDb();
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('buyerId', '==', buyerId), limit(100));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id })));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listOrdersByStore(storeId: string): Promise<Order[]> {
  assertDb();
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('storeIds', 'array-contains', storeId), limit(100));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id })));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllOrdersAdmin(): Promise<Order[]> {
  assertDb();
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id })));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  assertDb();
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ------------------------------------------------------------------
// Dev-Only Seeder (Triggered explicitly from Dev Tools panel)
// ------------------------------------------------------------------
export async function seedSampleMarketplace(currentUser: {
  uid: string;
  name: string;
  email: string;
}): Promise<{ stores: number; products: number; orders: number }> {
  assertDb();
  try {
    const batch = writeBatch(db);

    for (const store of SEED_STORES) {
      batch.set(doc(db, 'stores', store.id), {
        ...store,
        ownerId: currentUser.uid || store.ownerId,
        createdAt: serverTimestamp(),
      });
    }

    for (const product of SEED_PRODUCTS) {
      batch.set(doc(db, 'products', product.id), {
        ...product,
        createdAt: serverTimestamp(),
      });
    }

    const seedOrders = buildSeedOrders(currentUser.uid, currentUser.name, currentUser.email);
    for (const ord of seedOrders) {
      batch.set(doc(db, 'orders', ord.id), {
        ...ord,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return {
      stores: SEED_STORES.length,
      products: SEED_PRODUCTS.length,
      orders: seedOrders.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_batch');
  }
}
