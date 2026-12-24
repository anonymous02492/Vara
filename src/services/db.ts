import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  DeliveryOption,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Store,
  StoreCategory,
  StoreStatus,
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

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidUsernameFormat(username: string): boolean {
  return /^[a-z0-9_.-]{3,30}$/.test(username);
}

export function normalizeRole(raw: unknown): UserRole {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (value === 'admin' || value === 'vendor' || value === 'buyer') {
    return value;
  }
  return 'buyer';
}

function mapUserDoc(raw: Record<string, unknown>, fallbackUid?: string): UserProfile {
  const uid = typeof raw.uid === 'string' && raw.uid ? raw.uid : fallbackUid || '';
  return {
    ...(raw as unknown as UserProfile),
    uid,
    role: normalizeRole(raw.role),
    storeId: typeof raw.storeId === 'string' && raw.storeId ? raw.storeId : null,
    emailVerified: Boolean(raw.emailVerified),
  };
}

// ------------------------------------------------------------------
// Usernames (Unique Lookup)
// ------------------------------------------------------------------
export async function isUsernameAvailable(rawUsername: string): Promise<boolean> {
  assertDb();
  const username = normalizeUsername(rawUsername);
  if (!isValidUsernameFormat(username)) return false;
  const path = `usernames/${username}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', username));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function resolveEmailByUsername(rawUsername: string): Promise<string | null> {
  assertDb();
  const username = normalizeUsername(rawUsername);
  if (!isValidUsernameFormat(username)) return null;
  const path = `usernames/${username}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', username));
    if (!snap.exists()) return null;
    const data = snap.data() as { email?: string };
    return data.email ? data.email.toLowerCase() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function deriveUsernameFromEmail(email: string, uid: string): string {
  const prefix = email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 20);
  const suffix = uid.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || '001';
  const combined = `${prefix || 'user'}_${suffix}`.slice(0, 30);
  return combined.length >= 3 ? combined : `user_${suffix}`;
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
    return mapUserDoc(snap.data() as Record<string, unknown>, snap.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  assertDb();
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapUserDoc(snap.data() as Record<string, unknown>, snap.id));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function createUserProfile(input: {
  uid: string;
  username: string;
  name?: string;
  email: string;
  phone?: string;
  emailVerified: boolean;
}): Promise<UserProfile> {
  assertDb();
  const cleanEmail = input.email.trim().toLowerCase().slice(0, 200);
  const cleanUsername = normalizeUsername(input.username || deriveUsernameFromEmail(cleanEmail, input.uid));
  const path = `users/${input.uid}`;

  // Clients ALWAYS register with role: 'buyer' and storeId: null
  const userPayload = {
    uid: input.uid,
    username: cleanUsername,
    name: (input.name || cleanUsername || 'Vara Member').trim().slice(0, 120),
    email: cleanEmail,
    role: 'buyer' as const,
    storeId: null,
    phone: (input.phone || '').trim().slice(0, 30),
    emailVerified: Boolean(input.emailVerified),
    createdAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', input.uid), userPayload);
    batch.set(doc(db, 'usernames', cleanUsername), {
      uid: input.uid,
      username: cleanUsername,
      email: cleanEmail,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      ...userPayload,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncUserEmailVerified(uid: string, emailVerified: boolean): Promise<void> {
  assertDb();
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), { emailVerified: Boolean(emailVerified) });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserRoleAdmin(
  uid: string,
  role: UserRole,
  storeId: string | null = null
): Promise<void> {
  assertDb();
  const path = `users/${uid}`;
  const safeRole = normalizeRole(role);
  try {
    await updateDoc(doc(db, 'users', uid), {
      role: safeRole,
      storeId: safeRole === 'buyer' ? null : storeId,
      updatedAt: serverTimestamp(),
    });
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
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAllUsersAdmin(): Promise<UserProfile[]> {
  assertDb();
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => mapUserDoc(d.data() as Record<string, unknown>, d.id))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAllUsersAdmin(
  onData: (users: UserProfile[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  assertDb();
  const path = 'users';
  const q = query(collection(db, path), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        sortByCreatedDesc(
          snap.docs.map((d) => mapUserDoc(d.data() as Record<string, unknown>, d.id))
        )
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

// ------------------------------------------------------------------
// Stores
// ------------------------------------------------------------------
export function getEffectiveStoreStatus(store: Store): StoreStatus {
  if (store.status === 'pending' || store.status === 'approved' || store.status === 'suspended') {
    return store.status;
  }
  return store.isApproved ? 'approved' : 'pending';
}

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

export function subscribeApprovedStores(
  onData: (stores: Store[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  assertDb();
  const path = 'stores';
  const q = query(collection(db, path), where('isApproved', '==', true), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Store), id: d.id }))));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function listAllStoresAdmin(): Promise<Store[]> {
  assertDb();
  const path = 'stores';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Store), id: d.id })));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAllStoresAdmin(
  onData: (stores: Store[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  assertDb();
  const path = 'stores';
  const q = query(collection(db, path), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onData(sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Store), id: d.id }))));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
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

export async function updateStoreStatusAdmin(storeId: string, status: StoreStatus): Promise<void> {
  assertDb();
  const path = `stores/${storeId}`;
  try {
    await updateDoc(doc(db, 'stores', storeId), {
      status,
      isApproved: status === 'approved',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleStoreApproval(storeId: string, isApproved: boolean): Promise<void> {
  return updateStoreStatusAdmin(storeId, isApproved ? 'approved' : 'suspended');
}

export async function toggleStoreVerifiedAdmin(storeId: string, isVerified: boolean): Promise<void> {
  assertDb();
  const path = `stores/${storeId}`;
  try {
    await updateDoc(doc(db, 'stores', storeId), { isVerified: Boolean(isVerified) });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStoreAdmin(storeId: string): Promise<void> {
  assertDb();
  const path = `stores/${storeId}`;
  try {
    await deleteDoc(doc(db, 'stores', storeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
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
  const approved = Boolean(input.isApproved ?? false);
  const payload = {
    id,
    ownerId: input.ownerId,
    name: input.name.trim().slice(0, 100),
    slug,
    category: input.category,
    description: input.description.trim().slice(0, 500),
    location: input.location.trim().slice(0, 160),
    isApproved: approved,
    isVerified: approved,
    status: (approved ? 'approved' : 'pending') as StoreStatus,
    isOpen: true,
    logoUrl: input.logoUrl.slice(0, 500),
    bannerUrl: input.bannerUrl.slice(0, 500),
    isSeed: false,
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

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onError: (err: unknown) => void,
  maxItems = 100
): Unsubscribe {
  assertDb();
  const path = 'products';
  const q = query(collection(db, path), limit(maxItems));
  return onSnapshot(
    q,
    (snap) => {
      onData(sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id }))));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeAllProductsAdmin(
  onData: (products: Product[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  return subscribeProducts(onData, onError, 250);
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
    isSeed: false,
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
    buyerName: (input.buyerName || 'Vara Buyer').trim().slice(0, 120),
    buyerEmail: input.buyerEmail.trim().toLowerCase().slice(0, 200),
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
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id })));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAllOrdersAdmin(
  onData: (orders: Order[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  assertDb();
  const path = 'orders';
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      onData(sortByCreatedDesc(snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id }))));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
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
// Admin-Only Seeder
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
        status: 'approved',
        isVerified: true,
        isSeed: true,
        tag: 'seed',
        ownerId: currentUser.uid || store.ownerId,
        createdAt: serverTimestamp(),
      });
    }

    for (const product of SEED_PRODUCTS) {
      batch.set(doc(db, 'products', product.id), {
        ...product,
        isSeed: true,
        tag: 'seed',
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
    const firebaseErr = error as { code?: string; message?: string };
    const activeUid = auth?.currentUser?.uid ?? null;
    let firestoreUserRole: unknown = null;
    let roleReadError: string | null = null;

    if (activeUid) {
      try {
        const userSnap = await getDoc(doc(db, 'users', activeUid));
        firestoreUserRole = userSnap.exists()
          ? (userSnap.data() as { role?: unknown }).role ?? '(missing role field)'
          : '(users/{uid} document does not exist)';
      } catch (readErr) {
        const errObj = readErr as { code?: string; message?: string };
        roleReadError = `${errObj?.code ?? 'unknown'}: ${errObj?.message ?? String(readErr)}`;
      }
    }

    console.error('[Seed Products Failed]', {
      'auth.currentUser?.uid': activeUid,
      'auth.currentUser?.email': auth?.currentUser?.email ?? null,
      'auth.currentUser?.emailVerified': auth?.currentUser?.emailVerified ?? null,
      'firestore users/{uid}.role': firestoreUserRole,
      ...(roleReadError ? { roleReadError } : {}),
      'error.code': firebaseErr?.code ?? null,
      'error.message': firebaseErr?.message ?? String(error),
      rawError: error,
    });

    handleFirestoreError(error, OperationType.WRITE, 'seed_batch');
  }
}

export function isTaggedSeed(docData: { isSeed?: unknown; tag?: unknown } | null | undefined): boolean {
  if (!docData) return false;
  return docData.isSeed === true || docData.tag === 'seed';
}

async function deleteRefsInBatches(refs: Array<Parameters<ReturnType<typeof writeBatch>['delete']>[0]>): Promise<number> {
  if (refs.length === 0) return 0;
  const CHUNK_SIZE = 450;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const chunk = refs.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const ref of chunk) {
      batch.delete(ref);
    }
    await batch.commit();
  }
  return refs.length;
}

export function subscribeSeedProductCount(
  onCount: (count: number) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  assertDb();
  const path = 'products';
  const q = query(collection(db, path), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const count = snap.docs.filter((d) => isTaggedSeed(d.data() as { isSeed?: unknown; tag?: unknown })).length;
      onCount(count);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function deleteAllSeedProducts(): Promise<number> {
  assertDb();
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, path), limit(1000)));
    const refs = snap.docs
      .filter((d) => isTaggedSeed(d.data() as { isSeed?: unknown; tag?: unknown }))
      .map((d) => d.ref);
    return deleteRefsInBatches(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllTaggedSeeds(): Promise<{ products: number; stores: number }> {
  assertDb();
  try {
    const [prodSnap, storeSnap] = await Promise.all([
      getDocs(query(collection(db, 'products'), limit(1000))),
      getDocs(query(collection(db, 'stores'), limit(1000))),
    ]);

    const prodRefs = prodSnap.docs
      .filter((d) => isTaggedSeed(d.data() as { isSeed?: unknown; tag?: unknown }))
      .map((d) => d.ref);
    const storeRefs = storeSnap.docs
      .filter((d) => isTaggedSeed(d.data() as { isSeed?: unknown; tag?: unknown }))
      .map((d) => d.ref);

    await deleteRefsInBatches([...prodRefs, ...storeRefs]);
    return { products: prodRefs.length, stores: storeRefs.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'tagged_seeds');
  }
}

export async function deleteAllStoresAndProducts(): Promise<{ products: number; stores: number }> {
  assertDb();
  try {
    const [prodSnap, storeSnap] = await Promise.all([
      getDocs(query(collection(db, 'products'), limit(1000))),
      getDocs(query(collection(db, 'stores'), limit(1000))),
    ]);

    const prodRefs = prodSnap.docs.map((d) => d.ref);
    const storeRefs = storeSnap.docs.map((d) => d.ref);

    await deleteRefsInBatches([...prodRefs, ...storeRefs]);
    return { products: prodRefs.length, stores: storeRefs.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'all_stores_and_products');
  }
}
