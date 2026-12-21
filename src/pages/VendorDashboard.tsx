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
  { label: 'Campus Services Studio', url: VARA_IMAGES.servicesBanner },
  { label: 'Campus Essentials', url: VARA_IMAGES.hero },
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
      showToast(getFriendlyErrorMessage(error, 'Could not load vendor dashboard.'), 'error');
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
      showToast('Product name must be at least 2 characters.', 'error');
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
        showToast('Product updated.', 'success');
      } else {
        await createProduct({
          storeId: activeStoreId,
          storeName: store?.name || 'Campus Store',
          name: form.name,
          description: form.description,
          price: numericPrice,
          category: form.category,
          stock: numericStock,
          imageUrl: form.imageUrl,
          isAvailable: form.isAvailable,
        });
        showToast('Product added to catalog.', 'success');
      }
      setModalOpen(false);
      await refreshData();
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to save product.'), 'error');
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
      showToast(getFriendlyErrorMessage(error, 'Failed to delete product.'), 'error');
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
      showToast(`Store is now ${nextOpen ? 'open' : 'closed'}.`, 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not update store hours.'), 'error');
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-emerald-700">Vendor Portal</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {store?.name || 'Vendor Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {store
              ? `${store.category} · ${store.location}`
              : `Managing store ID: ${activeStoreId}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {store && (
            <button
              type="button"
              onClick={handleToggleOpen}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium border border-slate-300 bg-white rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              {store.isOpen ? 'Mark Store Closed' : 'Mark Store Open'}
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <section className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Store Orders</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.totalOrders}
          </p>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Pending Fulfillment</p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {metrics.pendingOrders}
          </p>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Simulated Store Revenue</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatNaira(metrics.storeRevenue)}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="mt-8 flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'products'}
          onClick={() => setTab('products')}
          className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
            tab === 'products' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Products ({products.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'orders'}
          onClick={() => setTab('orders')}
          className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
            tab === 'orders' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Orders ({orders.length})
        </button>
      </div>

      {loading ? (
        <div className="mt-6 h-64 bg-slate-100 rounded-xl animate-pulse" />
      ) : !store ? (
        <div className="mt-6 border border-slate-200 rounded-xl bg-slate-50 p-12 text-center">
          <StoreIcon className="w-7 h-7 text-slate-400 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-900">Store not found</p>
          <p className="mt-1 text-sm text-slate-500">
            Seed the sample marketplace in Dev Tools to populate your store catalog.
          </p>
        </div>
      ) : tab === 'products' ? (
        <section className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {products.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-slate-900">No products yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Click "Add Product" above to list your first campus item.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Product</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3 text-right">Price</th>
                    <th className="px-5 py-3 text-right">Stock</th>
                    <th className="px-5 py-3">Availability</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-11 h-11 rounded-md object-cover bg-slate-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate max-w-[240px]">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate max-w-[240px]">
                              {product.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                        {product.category}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {formatNaira(product.price)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                        {product.stock}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            product.isAvailable && product.stock > 0
                              ? 'text-emerald-700'
                              : 'text-rose-700'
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
                            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product)}
                            className="p-2 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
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
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <p className="text-sm font-semibold text-slate-900">No orders for this store yet</p>
              <p className="mt-1 text-xs text-slate-500">
                When buyers place orders containing your products, they appear here.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const storeItems = order.items.filter((i) => i.storeId === activeStoreId);
              const storeSub = storeItems.reduce((s, i) => s + i.price * i.quantity, 0);

              return (
                <article
                  key={order.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-mono font-semibold text-slate-900">
                        #{order.id.slice(-8).toUpperCase()}
                      </span>
                      <span>·</span>
                      <span>{order.buyerName}</span>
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
                        <span className="text-slate-900 font-medium">
                          {item.quantity} × {item.name}
                        </span>
                        <span className="font-mono text-slate-700 tabular-nums">
                          {formatNaira(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                    <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                      Fulfillment:{' '}
                      <strong className="text-slate-700">
                        {order.deliveryOption === 'campus_delivery'
                          ? 'Campus Delivery'
                          : 'Store Pickup'}
                      </strong>
                      {order.deliveryNote ? ` — ${order.deliveryNote}` : ''}
                    </p>
                  </div>

                  <div className="px-5 py-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      Store Share: {formatNaira(storeSub)}
                    </p>

                    <div className="flex items-center gap-2">
                      {order.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(order.id, 'cancelled')}
                            className="px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 bg-rose-50 rounded-md hover:bg-rose-100 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(order.id, 'ready')}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
                          >
                            Mark Ready
                          </button>
                        </>
                      )}
                      {order.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(order.id, 'completed')}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                      {(order.status === 'completed' || order.status === 'cancelled') && (
                        <span className="text-xs text-slate-400">Final status reached</span>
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 max-h-[92vh] overflow-y-auto animate-vara-fade"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Price (₦) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Stock Qty *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as StoreCategory })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:border-emerald-700 focus:outline-none bg-white"
                  >
                    <option value="Gadgets">Gadgets</option>
                    <option value="Cosmetics">Cosmetics</option>
                    <option value="Services">Services</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Image Preset</label>
                  <select
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:border-emerald-700 focus:outline-none bg-white"
                  >
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.url} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Available for purchase</span>
              </label>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
