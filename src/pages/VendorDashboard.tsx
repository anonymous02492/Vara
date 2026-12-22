import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Store as StoreIcon, Trash2, X } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import {
  createProduct,
  deleteProduct,
  getStoreById,
  listOrdersByStore,
  listProductsByStore,
  toggleStoreOpen,
  updateOrderStatus,
  updateProduct,
} from '../services/db';
import type { Order, OrderStatus, Product, Store, StoreCategory } from '../types';
import { formatNaira, formatOrderDate, getCategoryImage, VARA_IMAGES } from '../utils/format';

type Tab = 'products' | 'orders';

interface ProductFormState {
  name: string;
  description: string;
  price: string;
  category: StoreCategory;
  stock: string;
  imageUrl: string;
  isAvailable: boolean;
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
  const { storeId } = useAuth();
  const { showToast } = useToast();
  const activeStoreId = storeId || 'store-gadgets';

  const [tab, setTab] = useState<Tab>('products');
  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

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

  const refreshData = async () => {
    setLoading(true);
    try {
      const [storeDoc, storeProducts, storeOrders] = await Promise.all([
        getStoreById(activeStoreId),
        listProductsByStore(activeStoreId),
        listOrdersByStore(activeStoreId),
      ]);
      setStore(storeDoc);
      setProducts(storeProducts);
      setOrders(storeOrders);
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not load seller dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshData();
  }, [activeStoreId]);

  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => o.status === 'pending').length;
    const storeRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, order) => {
        const myItemsTotal = order.items
          .filter((item) => item.storeId === activeStoreId)
          .reduce((itemSum, i) => itemSum + i.price * i.quantity, 0);
        return sum + myItemsTotal;
      }, 0);
    return { totalOrders, pendingOrders, storeRevenue };
  }, [orders, activeStoreId]);

  const openAddModal = () => {
    const cat = store?.category || 'Gadgets';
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
          storeName: store?.name || editingProduct.storeName,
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
          storeId: activeStoreId,
          storeName: store?.name || 'Verified Seller',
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
      await refreshData();
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to save listing.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      await deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      showToast(`Deleted "${product.name}".`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to delete listing.'), 'error');
    }
  };

  const handleStatusUpdate = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      showToast(`Order marked as ${nextStatus}.`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to update order status.'), 'error');
    }
  };

  const handleToggleOpen = async () => {
    if (!store) return;
    const nextOpen = !store.isOpen;
    try {
      await toggleStoreOpen(store.id, nextOpen);
      setStore({ ...store, isOpen: nextOpen });
      showToast(`Seller status updated to ${nextOpen ? 'open' : 'closed'}.`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not update status.'), 'error');
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-28 md:pb-24">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b-[1.5px] border-[#0D0D0D]/15">
        <div>
          <p className="inline-block px-2 py-0.5 bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] text-[11px] font-extrabold text-[#0D0D0D] rounded">
            Vendor Portal
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0D0D0D] tracking-tight">
            {store?.name || 'Seller Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-[#525252]">
            {store
              ? `${store.category === 'Cosmetics' ? 'Skincare & Cosmetics' : store.category} · ${store.location}`
              : `Managing seller ID: ${activeStoreId}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {store && (
            <button
              type="button"
              onClick={handleToggleOpen}
              className="px-3.5 py-2 text-xs sm:text-sm font-bold border-[1.5px] border-[#0D0D0D] bg-white rounded-lg hover:bg-[#EAE6DC] cursor-pointer"
            >
              {store.isOpen ? 'Set Closed' : 'Set Open'}
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="vara-btn-accent inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold rounded-lg cursor-pointer"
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
          <p className="text-xs font-bold text-[#525252]">Pending Fulfillment</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0D0D0D] tabular-nums">
            {metrics.pendingOrders}
          </p>
        </div>
        <div className="bg-[#0D0D0D] text-white border-[1.5px] border-[#0D0D0D] shadow-[3px_3px_0px_#C8FF00] rounded-xl p-5">
          <p className="text-xs font-bold text-[#D4D4D4]">Simulated Revenue</p>
          <p className="mt-2 text-3xl font-extrabold text-[#C8FF00] tabular-nums">
            {formatNaira(metrics.storeRevenue)}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="mt-8 flex items-center gap-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'products'}
          onClick={() => setTab('products')}
          className={`px-4 py-2 text-sm font-bold border-[1.5px] rounded-lg transition-all cursor-pointer tabular-nums ${
            tab === 'products'
              ? 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D] shadow-[2px_2px_0px_#0D0D0D]'
              : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/30 hover:border-[#0D0D0D]'
          }`}
        >
          Listings ({products.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'orders'}
          onClick={() => setTab('orders')}
          className={`px-4 py-2 text-sm font-bold border-[1.5px] rounded-lg transition-all cursor-pointer tabular-nums ${
            tab === 'orders'
              ? 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D] shadow-[2px_2px_0px_#0D0D0D]'
              : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/30 hover:border-[#0D0D0D]'
          }`}
        >
          Orders ({orders.length})
        </button>
      </div>

      {loading ? (
        <div className="mt-6 h-64 bg-[#EAE6DC] rounded-xl animate-pulse" />
      ) : !store ? (
        <div className="mt-6 vara-surface rounded-xl p-12 text-center">
          <StoreIcon className="w-7 h-7 text-[#0D0D0D] mx-auto mb-3" />
          <p className="text-base font-extrabold text-[#0D0D0D]">Seller not found</p>
          <p className="mt-1 text-sm text-[#525252]">
            No storefront is assigned to your account yet. Contact the marketplace administrator for approval.
          </p>
        </div>
      ) : tab === 'products' ? (
        <section className="mt-6 vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl overflow-hidden">
          {products.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-extrabold text-[#0D0D0D]">No listings yet</p>
              <p className="mt-1 text-xs text-[#525252]">
                Click "Add Listing" above to publish your first product or service.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F5F0] border-b-[1.5px] border-[#0D0D0D] text-xs font-extrabold text-[#0D0D0D]">
                  <tr>
                    <th className="px-5 py-3">Listing</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3 text-right">Price</th>
                    <th className="px-5 py-3 text-right">Stock</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0D0D0D]/10">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-[#F7F5F0]/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-11 h-11 rounded-lg object-cover border-[1.5px] border-[#0D0D0D] bg-[#EAE6DC] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-[#0D0D0D] truncate max-w-[240px]">
                              {product.name}
                            </p>
                            <p className="text-xs text-[#525252] truncate max-w-[240px]">
                              {product.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#525252] whitespace-nowrap">
                        {product.category === 'Cosmetics' ? 'Skincare' : product.category}
                      </td>
                      <td className="px-5 py-3.5 text-right font-extrabold text-[#0D0D0D] tabular-nums whitespace-nowrap">
                        {formatNaira(product.price)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-[#0D0D0D] tabular-nums">
                        {product.stock}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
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
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="p-2 text-[#0D0D0D] hover:bg-[#C8FF00] rounded-md cursor-pointer"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product)}
                            className="p-2 text-[#525252] hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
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
            <div className="vara-surface rounded-xl p-12 text-center">
              <p className="text-sm font-extrabold text-[#0D0D0D]">No orders yet</p>
              <p className="mt-1 text-xs text-[#525252]">
                When buyers order your products or services, they appear here.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const storeItems = order.items.filter((i) => i.storeId === activeStoreId);
              const storeSub = storeItems.reduce((s, i) => s + i.price * i.quantity, 0);

              return (
                <article
                  key={order.id}
                  className="vara-surface shadow-[3px_3px_0px_#0D0D0D] rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-[#F7F5F0] border-b-[1.5px] border-[#0D0D0D] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs font-semibold text-[#525252] flex flex-wrap items-center gap-x-3 gap-y-1">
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
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="p-5 space-y-3">
                    {storeItems.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm gap-4">
                        <span className="text-[#0D0D0D] font-bold">
                          {item.quantity} × {item.name}
                        </span>
                        <span className="font-extrabold text-[#0D0D0D] tabular-nums">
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
                  </div>

                  <div className="px-5 py-3.5 border-t border-[#0D0D0D]/10 flex flex-wrap items-center justify-between gap-3 bg-[#F7F5F0]/50">
                    <p className="text-sm font-extrabold text-[#0D0D0D] tabular-nums">
                      Seller Share: {formatNaira(storeSub)}
                    </p>

                    <div className="flex items-center gap-2">
                      {order.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(order.id, 'cancelled')}
                            className="px-3 py-1.5 text-xs font-bold text-rose-800 border-[1.5px] border-rose-800 bg-rose-50 rounded-md hover:bg-rose-100 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(order.id, 'ready')}
                            className="vara-btn-ink px-3.5 py-1.5 text-xs font-extrabold rounded-md cursor-pointer"
                          >
                            Mark Ready
                          </button>
                        </>
                      )}
                      {order.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(order.id, 'completed')}
                          className="vara-btn-accent px-3.5 py-1.5 text-xs font-extrabold rounded-md cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                      {(order.status === 'completed' || order.status === 'cancelled') && (
                        <span className="text-xs font-semibold text-[#737373]">Final status</span>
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
            className="w-full max-w-lg bg-white border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#0D0D0D] rounded-xl p-6 max-h-[92vh] overflow-y-auto animate-vara-fade"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#0D0D0D]/15">
              <h2 className="text-lg font-extrabold text-[#0D0D0D]">
                {editingProduct ? 'Edit Listing' : 'Add New Listing'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[#0D0D0D] border-[1.5px] border-[#0D0D0D] rounded-md hover:bg-[#C8FF00] cursor-pointer"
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
                  className="w-full h-10 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none"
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
                    className="w-full h-10 px-3 text-sm font-bold tabular-nums border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none"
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
                    className="w-full h-10 px-3 text-sm font-bold tabular-nums border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as StoreCategory })
                    }
                    className="w-full h-10 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none bg-white"
                  >
                    <option value="Gadgets">Gadgets</option>
                    <option value="Cosmetics">Skincare & Cosmetics</option>
                    <option value="Services">Services</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0D0D0D] mb-1">Image Preset</label>
                  <select
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    className="w-full h-10 px-3 text-sm font-medium border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none bg-white"
                  >
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.url} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-semibold text-[#0D0D0D] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                  className="rounded border-[#0D0D0D]"
                />
                <span>Available for purchase</span>
              </label>

              <div className="pt-4 border-t border-[#0D0D0D]/15 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#F7F5F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="vara-btn-accent px-5 py-2 text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
