import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  KeyRound,
  Package,
  Pencil,
  Plus,
  ShieldCheck,
  Store as StoreIcon,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { SafeImage } from '../components/SafeImage';
import { StatusBadge } from '../components/StatusBadge';
import { VerifiedStoreBadge } from '../components/VerifiedStoreBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import {
  createProduct,
  createVendorStoreAndLink,
  deleteProduct,
  getStoreById,
  listProductsByStore,
  markOrderReadyForPickup,
  requestStoreVerification,
  subscribeOrdersByStore,
  toggleStoreOpen,
  updateOrderStatus,
  updateProduct,
  updateVendorStoreProfile,
  verifyOrderHandoffPin,
} from '../services/db';
import type { Order, Product, Store, StoreCategory } from '../types';
import {
  formatRemainingTime,
  getEffectiveVerificationStatus,
  isStoreVerified,
} from '../utils/escrow';
import {
  formatNaira,
  formatOrderDate,
  getCategoryBanner,
  getCategoryImage,
  VARA_IMAGES,
} from '../utils/format';

type Tab = 'store' | 'products' | 'orders';

interface ProductFormState {
  name: string;
  description: string;
  price: string;
  category: StoreCategory;
  stock: string;
  imageUrl: string;
  isAvailable: boolean;
}

interface StoreFormState {
  name: string;
  category: StoreCategory;
  description: string;
  location: string;
  contact: string;
  hours: string;
  logoUrl: string;
  bannerUrl: string;
  isOpen: boolean;
}

const IMAGE_PRESETS = [
  { label: 'Tech Audio & Power', url: VARA_IMAGES.techAudio },
  { label: 'Gadgets Shelf', url: VARA_IMAGES.gadgetsBanner },
  { label: 'Skincare Kit', url: VARA_IMAGES.skincareKit },
  { label: 'Cosmetics Shelf', url: VARA_IMAGES.cosmeticsBanner },
  { label: 'Studio & Services', url: VARA_IMAGES.servicesBanner },
  { label: 'Curated Essentials', url: VARA_IMAGES.hero },
];

export function VendorDashboard() {
  const { user, storeId, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const initialTab = (location.state as { tab?: Tab } | null)?.tab;

  const [tab, setTab] = useState<Tab>(initialTab || (storeId ? 'products' : 'store'));
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [storeSaving, setStoreSaving] = useState(false);
  const [requestingVerify, setRequestingVerify] = useState(false);
  const [storeForm, setStoreForm] = useState<StoreFormState>({
    name: '',
    category: 'Gadgets',
    description: '',
    location: '',
    contact: '',
    hours: '',
    logoUrl: VARA_IMAGES.techAudio,
    bannerUrl: VARA_IMAGES.gadgetsBanner,
    isOpen: true,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ProductFormState>({
    name: '',
    description: '',
    price: '',
    category: 'Gadgets',
    stock: '10',
    imageUrl: VARA_IMAGES.techAudio,
    isAvailable: true,
  });

  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const populateStoreForm = (s: Store) => {
    setStoreForm({
      name: s.name || '',
      category: s.category || 'Gadgets',
      description: s.description || '',
      location: s.location || '',
      contact: s.contact || '',
      hours: s.hours || '',
      logoUrl: s.logoUrl || getCategoryImage(s.category),
      bannerUrl: s.bannerUrl || getCategoryBanner(s.category),
      isOpen: s.isOpen,
    });
  };

  const refreshStoreAndProducts = async (targetStoreId: string) => {
    setLoading(true);
    try {
      const [storeDoc, storeProducts] = await Promise.all([
        getStoreById(targetStoreId),
        listProductsByStore(targetStoreId),
      ]);
      setStore(storeDoc);
      if (storeDoc) populateStoreForm(storeDoc);
      setProducts(storeProducts);
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not load seller dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!storeId) {
      setStore(null);
      setProducts([]);
      setOrders([]);
      setTab('store');
      setLoading(false);
      return;
    }
    void refreshStoreAndProducts(storeId);
  }, [storeId]);

  // Live orders listener for this store
  useEffect(() => {
    if (!storeId) return;
    const unsub = subscribeOrdersByStore(
      storeId,
      (data) => setOrders(data),
      (error) => {
        showToast(getFriendlyErrorMessage(error, 'Failed to sync store orders.'), 'error');
      }
    );
    return () => unsub();
  }, [storeId, showToast]);

  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const awaitingAction = orders.filter(
      (o) => o.status === 'paid_held' || o.status === 'pending' || o.status === 'ready_for_pickup'
    ).length;
    const storeRevenue = orders
      .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
      .reduce((sum, order) => {
        const myItemsTotal = order.items
          .filter((item) => item.storeId === storeId)
          .reduce((itemSum, i) => itemSum + i.price * i.quantity, 0);
        return sum + myItemsTotal;
      }, 0);
    return { totalOrders, awaitingAction, storeRevenue };
  }, [orders, storeId]);

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (storeForm.name.trim().length < 2) {
      showToast('Store name must be at least 2 characters.', 'error');
      return;
    }
    if (storeForm.description.trim().length < 5) {
      showToast('Store description must be at least 5 characters.', 'error');
      return;
    }
    if (storeForm.location.trim().length < 2) {
      showToast('Enter a location or campus area.', 'error');
      return;
    }
    if (storeForm.logoUrl.length > 500 || storeForm.bannerUrl.length > 500) {
      showToast('Image URLs must be 500 characters or fewer.', 'error');
      return;
    }

    setStoreSaving(true);
    try {
      if (store) {
        await updateVendorStoreProfile(store.id, storeForm);
        setStore({
          ...store,
          name: storeForm.name.trim(),
          category: storeForm.category,
          description: storeForm.description.trim(),
          location: storeForm.location.trim(),
          contact: storeForm.contact.trim(),
          hours: storeForm.hours.trim(),
          logoUrl: storeForm.logoUrl.trim(),
          bannerUrl: storeForm.bannerUrl.trim(),
          isOpen: storeForm.isOpen,
        });
        showToast('Store profile updated.', 'success');
      } else {
        const created = await createVendorStoreAndLink(user.uid, storeForm);
        setStore(created);
        populateStoreForm(created);
        await refreshProfile();
        showToast('Store created! Pending admin approval to appear in the marketplace.', 'success');
      }
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to save store profile.'), 'error');
    } finally {
      setStoreSaving(false);
    }
  };

  const handleRequestVerification = async () => {
    if (!store) return;
    setRequestingVerify(true);
    try {
      await requestStoreVerification(store.id);
      setStore({ ...store, verificationStatus: 'pending' });
      showToast('Verification requested! Vara Admin has been notified.', 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not request verification.'), 'error');
    } finally {
      setRequestingVerify(false);
    }
  };

  const openAddModal = () => {
    if (!store) {
      showToast('Create your store profile first.', 'info');
      setTab('store');
      return;
    }
    const cat = store.category || 'Gadgets';
    setEditingProduct(null);
    setForm({
      name: '',
      description: '',
      price: '',
      category: cat,
      stock: '10',
      imageUrl: getCategoryImage(cat),
      isAvailable: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      stock: String(product.stock),
      imageUrl: product.imageUrl,
      isAvailable: product.isAvailable,
    });
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    const numericPrice = Number(form.price);
    const numericStock = Math.round(Number(form.stock));

    if (form.name.trim().length < 2) {
      showToast('Listing name must be at least 2 characters.', 'error');
      return;
    }
    if (form.description.trim().length < 5) {
      showToast('Description must be at least 5 characters.', 'error');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      showToast('Enter a valid price greater than ₦0.', 'error');
      return;
    }
    if (!Number.isFinite(numericStock) || numericStock < 0) {
      showToast('Enter a valid stock count (0 or higher).', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          name: form.name,
          storeName: store.name,
          description: form.description,
          price: numericPrice,
          category: form.category,
          stock: numericStock,
          imageUrl: form.imageUrl,
          isAvailable: form.isAvailable,
        });
        showToast('Listing updated.', 'success');
      } else {
        await createProduct({
          storeId: store.id,
          storeName: store.name,
          name: form.name,
          description: form.description,
          price: numericPrice,
          category: form.category,
          stock: numericStock,
          imageUrl: form.imageUrl,
          isAvailable: form.isAvailable,
        });
        showToast('Listing added.', 'success');
      }
      setModalOpen(false);
      await refreshStoreAndProducts(store.id);
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to save listing.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!pendingDeleteProduct) return;
    setDeletingProduct(true);
    try {
      await deleteProduct(pendingDeleteProduct.id);
      setProducts((prev) => prev.filter((p) => p.id !== pendingDeleteProduct.id));
      showToast(`Deleted "${pendingDeleteProduct.name}".`, 'success');
      setPendingDeleteProduct(null);
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to delete listing.'), 'error');
    } finally {
      setDeletingProduct(false);
    }
  };

  const handleMarkReady = async (order: Order) => {
    setBusyOrderId(order.id);
    try {
      await markOrderReadyForPickup(order);
      showToast('Order marked ready for pickup! Buyer notified.', 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to update order status.'), 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleVerifyPin = async (order: Order) => {
    const rawPin = pinInputs[order.id] || '';
    if (!/^\d{6}$/.test(rawPin.trim())) {
      showToast('Enter the buyer’s 6-digit handoff PIN.', 'error');
      return;
    }
    setBusyOrderId(order.id);
    try {
      await verifyOrderHandoffPin(order, rawPin);
      setPinInputs((prev) => ({ ...prev, [order.id]: '' }));
      showToast('PIN verified! 48-hour inspection window started.', 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'PIN verification failed.'), 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleLegacyStatus = async (orderId: string, nextStatus: 'completed' | 'cancelled') => {
    setBusyOrderId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
      showToast(`Order marked as ${nextStatus}.`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to update order status.'), 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleToggleOpen = async () => {
    if (!store) return;
    const nextOpen = !store.isOpen;
    try {
      await toggleStoreOpen(store.id, nextOpen);
      setStore({ ...store, isOpen: nextOpen });
      setStoreForm((prev) => ({ ...prev, isOpen: nextOpen }));
      showToast(`Store status updated to ${nextOpen ? 'open' : 'closed'}.`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not update status.'), 'error');
    }
  };

  const verificationStatus = getEffectiveVerificationStatus(store);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-28 md:pb-24">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b-[1.5px] border-[#0D0D0D]/15">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block px-2 py-0.5 bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] text-[11px] font-extrabold text-[#0D0D0D] rounded">
              Vendor Portal
            </span>
            {store && isStoreVerified(store) && <VerifiedStoreBadge compact />}
            {store && !store.isApproved && (
              <span className="inline-block px-2 py-0.5 bg-[#FFF3CD] border-[1.5px] border-[#0D0D0D] text-[11px] font-bold text-[#0D0D0D] rounded">
                Pending Store Approval
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0D0D0D] tracking-tight">
            {store?.name || 'Set Up Your Store'}
          </h1>
          <p className="mt-1 text-sm text-[#525252]">
            {store
              ? `${store.category === 'Cosmetics' ? 'Skincare & Cosmetics' : store.category} · ${store.location}`
              : 'Create your storefront profile to publish listings and accept escrow orders.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {store && (
            <button
              type="button"
              onClick={() => void handleToggleOpen()}
              className="min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-bold border-[1.5px] border-[#0D0D0D] bg-white rounded-lg hover:bg-[#EAE6DC] cursor-pointer"
            >
              {store.isOpen ? 'Set Closed' : 'Set Open'}
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="vara-btn-accent min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Listing</span>
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <section className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl p-5">
          <p className="text-xs font-bold text-[#525252]">Total Orders</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0D0D0D] tabular-nums">
            {metrics.totalOrders}
          </p>
        </div>
        <div className="vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl p-5">
          <p className="text-xs font-bold text-[#525252]">Active Fulfillment</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0D0D0D] tabular-nums">
            {metrics.awaitingAction}
          </p>
        </div>
        <div className="bg-[#0D0D0D] text-white border-[1.5px] border-[#0D0D0D] shadow-[3px_3px_0px_#C8FF00] rounded-xl p-5">
          <p className="text-xs font-bold text-[#D4D4D4]">Escrow Revenue (Test)</p>
          <p className="mt-2 text-3xl font-extrabold text-[#C8FF00] tabular-nums">
            {formatNaira(metrics.storeRevenue)}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-1" role="tablist">
        {(
          [
            { id: 'store', label: 'My Store' },
            { id: 'products', label: `Listings (${products.length})` },
            { id: 'orders', label: `Orders (${orders.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-[44px] px-4 py-2 text-sm font-bold border-[1.5px] rounded-lg transition-all cursor-pointer tabular-nums whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D] shadow-[2px_2px_0px_#0D0D0D]'
                : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/30 hover:border-[#0D0D0D]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-6 h-64 bg-[#EAE6DC] rounded-xl animate-pulse" />
      ) : tab === 'store' ? (
        <section className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Store Form */}
          <form
            onSubmit={handleSaveStore}
            className="lg:col-span-8 vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-lg font-extrabold text-[#0D0D0D]">
              {store ? 'Edit Store Profile' : 'Create Your Store Profile'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Store Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={storeForm.name}
                  onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
                  placeholder="e.g. Lagos Tech Corner"
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg bg-white focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Category *</label>
                <select
                  value={storeForm.category}
                  onChange={(e) =>
                    setStoreForm({ ...storeForm, category: e.target.value as StoreCategory })
                  }
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg bg-white focus:outline-none"
                >
                  <option value="Gadgets">Gadgets</option>
                  <option value="Cosmetics">Skincare &amp; Cosmetics</option>
                  <option value="Services">Services</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Description *</label>
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={500}
                value={storeForm.description}
                onChange={(e) => setStoreForm({ ...storeForm, description: e.target.value })}
                placeholder="Tell buyers what you sell, pickup details, and turnaround time..."
                className="w-full p-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg bg-white focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">
                  Location / Campus Area *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={storeForm.location}
                  onChange={(e) => setStoreForm({ ...storeForm, location: e.target.value })}
                  placeholder="e.g. Faculty Hall, Stand 3"
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg bg-white focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">
                  Contact (Phone / Handle)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={storeForm.contact}
                  onChange={(e) => setStoreForm({ ...storeForm, contact: e.target.value })}
                  placeholder="e.g. 0803 123 4567"
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg bg-white focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">
                  Opening Hours
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={storeForm.hours}
                  onChange={(e) => setStoreForm({ ...storeForm, hours: e.target.value })}
                  placeholder="e.g. Mon–Sat · 9am–6pm"
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg bg-white focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">
                  Logo Image URL (or preset below)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={storeForm.logoUrl}
                  onChange={(e) => setStoreForm({ ...storeForm, logoUrl: e.target.value })}
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">
                  Logo Preset
                </label>
                <select
                  value={
                    IMAGE_PRESETS.some((p) => p.url === storeForm.logoUrl)
                      ? storeForm.logoUrl
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) setStoreForm({ ...storeForm, logoUrl: e.target.value });
                  }}
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg bg-white focus:outline-none"
                >
                  <option value="">Choose preset...</option>
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">
                  Banner Image URL
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={storeForm.bannerUrl}
                  onChange={(e) => setStoreForm({ ...storeForm, bannerUrl: e.target.value })}
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={storeSaving}
              className="vara-btn-accent min-h-[46px] px-6 py-2.5 text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {storeSaving
                ? 'Saving...'
                : store
                  ? 'Save Store Profile'
                  : 'Create Store Profile'}
            </button>
          </form>

          {/* Verification Status Card */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-[#0D0D0D] text-white border-[1.5px] border-[#0D0D0D] shadow-[4px_4px_0px_#C8FF00] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#C8FF00]" />
                  <span>Store Verification</span>
                </h3>
                <StatusBadge status={verificationStatus} />
              </div>

              <p className="text-xs text-[#D4D4D4] leading-relaxed">
                {verificationStatus === 'verified'
                  ? 'Your store displays the Verified Store badge across listings, store pages, and checkout.'
                  : verificationStatus === 'pending'
                    ? 'Your verification request is with Vara Admin. You will receive an in-app notification once reviewed.'
                    : 'Request verification so buyers see the Verified Store shield badge next to your store name.'}
              </p>

              {store && verificationStatus === 'unverified' && (
                <button
                  type="button"
                  disabled={requestingVerify}
                  onClick={() => void handleRequestVerification()}
                  className="vara-btn-accent w-full min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {requestingVerify ? 'Requesting...' : 'Request Verification'}
                </button>
              )}

              {!store && (
                <p className="text-xs text-[#C8FF00] font-semibold">
                  Create your store profile first to request verification.
                </p>
              )}
            </div>

            {store && (
              <div className="vara-surface rounded-xl p-4 space-y-2.5">
                <p className="text-xs font-extrabold text-[#0D0D0D]">Storefront Preview</p>
                <div className="h-28 rounded-lg overflow-hidden border-[1.5px] border-[#0D0D0D] bg-[#EAE6DC]">
                  <SafeImage
                    src={storeForm.bannerUrl}
                    alt={storeForm.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <p className="text-sm font-extrabold text-[#0D0D0D] truncate">
                    {storeForm.name || 'Store Name'}
                  </p>
                  {isStoreVerified(store) && <VerifiedStoreBadge compact />}
                </div>
                <p className="text-xs text-[#525252] truncate">{storeForm.location}</p>
              </div>
            )}
          </aside>
        </section>
      ) : !store ? (
        <div className="mt-6">
          <EmptyState
            icon={StoreIcon}
            title="Create your store first"
            description="Set up your storefront in the My Store tab to add listings and receive escrow orders."
            actionLabel="Go to My Store"
            onAction={() => setTab('store')}
          />
        </div>
      ) : tab === 'products' ? (
        <section className="mt-6">
          {products.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No listings here yet"
              description="No listings here yet — check back soon or list the first item."
              actionLabel="Add First Listing"
              onAction={openAddModal}
            />
          ) : (
            <div className="vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F5F0] border-b-[1.5px] border-[#0D0D0D] text-xs font-extrabold text-[#0D0D0D]">
                  <tr>
                    <th className="px-4 py-3">Listing</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0D0D0D]/10">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-[#F7F5F0]/60">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-11 h-11 rounded-lg object-cover border-[1.5px] border-[#0D0D0D] bg-[#EAE6DC] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-[#0D0D0D] truncate max-w-[220px]">
                              {product.name}
                            </p>
                            <p className="text-xs text-[#525252] truncate max-w-[220px]">
                              {product.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#525252] whitespace-nowrap">
                        {product.category === 'Cosmetics' ? 'Skincare' : product.category}
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-[#0D0D0D] tabular-nums whitespace-nowrap">
                        {formatNaira(product.price)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-[#0D0D0D] tabular-nums">
                        {product.stock}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold ${
                            product.isAvailable && product.stock > 0
                              ? 'text-[#0D0D0D] bg-[#C8FF00] px-2 py-0.5 border border-[#0D0D0D] rounded'
                              : 'text-rose-800 bg-rose-50 px-2 py-0.5 border border-rose-300 rounded'
                          }`}
                        >
                          {product.isAvailable && product.stock > 0 ? 'In stock' : 'Unavailable'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#0D0D0D] hover:bg-[#C8FF00] rounded-md cursor-pointer"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteProduct(product)}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#525252] hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="mt-6 space-y-4">
          {orders.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No incoming orders yet"
              description="When buyers place escrow orders for your products or services, they appear here in real time."
            />
          ) : (
            orders.map((order) => {
              const storeItems = order.items.filter((i) => i.storeId === store.id);
              const storeSub = storeItems.reduce((s, i) => s + i.price * i.quantity, 0);
              const isBusy = busyOrderId === order.id;

              return (
                <article
                  key={order.id}
                  className="vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl overflow-hidden"
                >
                  <div className="px-4 sm:px-5 py-3.5 bg-[#F7F5F0] border-b-[1.5px] border-[#0D0D0D] flex flex-wrap items-center justify-between gap-2.5">
                    <div className="text-xs font-semibold text-[#525252] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-extrabold text-[#0D0D0D] tabular-nums">
                        #{order.id.slice(-8).toUpperCase()}
                      </span>
                      <span>·</span>
                      <span className="text-[#0D0D0D]">{order.buyerName}</span>
                      <span>·</span>
                      <span>{order.buyerPhone}</span>
                      <span>·</span>
                      <span>{formatOrderDate(order.createdAt)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {order.escrowStatus && <StatusBadge status={order.escrowStatus} />}
                      <StatusBadge status={order.status} />
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 space-y-3">
                    {storeItems.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm gap-4">
                        <span className="text-[#0D0D0D] font-bold">
                          {item.quantity} × {item.name}
                        </span>
                        <span className="font-extrabold text-[#0D0D0D] tabular-nums shrink-0">
                          {formatNaira(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                    <p className="text-xs text-[#525252] pt-2 border-t border-[#0D0D0D]/10">
                      Fulfillment:{' '}
                      <strong className="text-[#0D0D0D]">
                        {order.deliveryOption === 'campus_delivery'
                          ? 'Direct Delivery'
                          : 'Seller Pickup'}
                      </strong>
                      {order.deliveryNote ? ` — ${order.deliveryNote}` : ''}
                    </p>

                    {order.status === 'inspection_window' && (
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-400 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold">
                          <Timer className="w-4 h-4 shrink-0" />
                          <span>Handoff verified — buyer inspection window</span>
                        </span>
                        <span className="font-extrabold tabular-nums">
                          {formatRemainingTime(order.inspectionEndsAt, nowMs)}
                        </span>
                      </div>
                    )}

                    {order.status === 'disputed' && (
                      <div className="p-3 rounded-lg bg-rose-50 border border-rose-400 text-xs text-rose-950 space-y-1">
                        <p className="font-extrabold inline-flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Dispute Open — Payout Frozen</span>
                        </p>
                        <p>{order.disputeReason || 'Awaiting admin review.'}</p>
                      </div>
                    )}

                    {/* PIN Verification panel for Vendor when ready_for_pickup */}
                    {order.status === 'ready_for_pickup' && order.handoffPinHash && (
                      <div className="p-3.5 rounded-xl bg-[#0D0D0D] text-white space-y-2.5">
                        <p className="text-xs font-extrabold text-[#C8FF00] inline-flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Verify Buyer Handoff PIN</span>
                        </p>
                        <p className="text-[11px] text-[#D4D4D4]">
                          Ask the buyer for their 6-digit code at handoff to start the 48-hour
                          inspection window.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            pattern="\d{6}"
                            placeholder="Enter 6-digit PIN"
                            value={pinInputs[order.id] || ''}
                            onChange={(e) =>
                              setPinInputs((prev) => ({
                                ...prev,
                                [order.id]: e.target.value.replace(/\D/g, '').slice(0, 6),
                              }))
                            }
                            aria-label={`Handoff PIN for order ${order.id}`}
                            className="flex-1 h-11 px-3 text-base font-extrabold tracking-[0.25em] text-center bg-white text-[#0D0D0D] border-[1.5px] border-[#C8FF00] rounded-lg tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={isBusy || (pinInputs[order.id] || '').length !== 6}
                            onClick={() => void handleVerifyPin(order)}
                            className="vara-btn-accent min-h-[44px] px-4 py-2 text-sm font-extrabold rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            {isBusy ? 'Verifying...' : 'Verify PIN'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="px-4 sm:px-5 py-3.5 border-t border-[#0D0D0D]/10 flex flex-wrap items-center justify-between gap-3 bg-[#F7F5F0]/50">
                    <p className="text-sm font-extrabold text-[#0D0D0D] tabular-nums">
                      Seller Share: {formatNaira(storeSub)}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      {(order.status === 'paid_held' || order.status === 'pending') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleMarkReady(order)}
                          className="vara-btn-ink min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                          {isBusy ? 'Updating...' : 'Mark Ready for Pickup'}
                        </button>
                      )}
                      {order.status === 'ready' && !order.handoffPinHash && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleLegacyStatus(order.id, 'completed')}
                          className="vara-btn-accent min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-lg cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                      {order.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Escrow Released</span>
                        </span>
                      )}
                      {(order.status === 'cancelled' || order.status === 'refunded') && (
                        <span className="text-xs font-semibold text-[#737373]">Closed</span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0D0D]/60"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg bg-white border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#0D0D0D] rounded-xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto animate-vara-fade"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#0D0D0D]/15">
              <h2 className="text-lg font-extrabold text-[#0D0D0D]">
                {editingProduct ? 'Edit Listing' : 'Add New Listing'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#0D0D0D] border-[1.5px] border-[#0D0D0D] rounded-md hover:bg-[#C8FF00] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Listing Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Price (₦) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full h-11 px-3 text-sm font-bold tabular-nums border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Stock Qty *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full h-11 px-3 text-sm font-bold tabular-nums border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as StoreCategory })
                    }
                    className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none bg-white"
                  >
                    <option value="Gadgets">Gadgets</option>
                    <option value="Cosmetics">Skincare &amp; Cosmetics</option>
                    <option value="Services">Services</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Image Preset</label>
                  <select
                    value={
                      IMAGE_PRESETS.some((p) => p.url === form.imageUrl) ? form.imageUrl : ''
                    }
                    onChange={(e) => {
                      if (e.target.value) setForm({ ...form, imageUrl: e.target.value });
                    }}
                    className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none bg-white"
                  >
                    <option value="">Custom URL below...</option>
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.url} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Image URL</label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full h-11 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-sm font-semibold text-[#0D0D0D] cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                  className="w-5 h-5 rounded border-[#0D0D0D]"
                />
                <span>Available for purchase</span>
              </label>

              <div className="pt-4 border-t border-[#0D0D0D]/15 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#F7F5F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="vara-btn-accent min-h-[44px] px-5 py-2 text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Listing Confirmation */}
      <ConfirmModal
        open={Boolean(pendingDeleteProduct)}
        title="Are you sure?"
        confirmLabel="Yes, delete"
        busy={deletingProduct}
        onCancel={() => setPendingDeleteProduct(null)}
        onConfirm={() => void handleConfirmDeleteProduct()}
        message={
          pendingDeleteProduct ? (
            <>
              Do you want to delete{' '}
              <strong className="text-[#0D0D0D]">{pendingDeleteProduct.name}</strong> from your
              store? This removes it from the live marketplace immediately.
            </>
          ) : null
        }
      />
    </main>
  );
}
