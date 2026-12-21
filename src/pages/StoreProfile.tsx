import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Package } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { SafeImage } from '../components/SafeImage';
import { StatusBadge } from '../components/StatusBadge';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import { getStoreById, listProductsByStore } from '../services/db';
import type { Product, Store } from '../types';

export function StoreProfile() {
  const { storeId } = useParams<{ storeId: string }>();
  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();

  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (!storeId) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [storeDoc, storeProducts] = await Promise.all([
          getStoreById(storeId!),
          listProductsByStore(storeId!),
        ]);
        if (!cancelled) {
          setStore(storeDoc);
          setProducts(storeProducts);
        }
      } catch (error) {
        if (!cancelled) {
          showToast(getFriendlyErrorMessage(error, 'Failed to load store details.'), 'error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [storeId, showToast]);

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="h-56 sm:h-72 bg-slate-100 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  if (!store) {
    return (
      <main className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">Store not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          This store may be suspended or removed from the campus catalog.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>All Stores</span>
      </Link>

      {/* Store Header Banner */}
      <section className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div className="relative h-48 sm:h-64 bg-slate-100">
          <SafeImage
            src={store.bannerUrl}
            alt={store.name}
            fallbackLabel={store.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
            <div className="text-white">
              <p className="text-xs font-medium text-emerald-300">{store.category}</p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">{store.name}</h1>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-200">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>{store.location}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              {store.isApproved && <StatusBadge status="verified" />}
              <StatusBadge status={store.isOpen ? 'open' : 'closed'} />
            </div>
          </div>
        </div>
        <div className="p-5 sm:p-6 border-t border-slate-100">
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            {store.description}
          </p>
        </div>
      </section>

      {/* Store Products */}
      <section className="mt-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-slate-900">
            Catalog ({products.length})
          </h2>
        </div>

        {products.length === 0 ? (
          <div className="border border-slate-200 rounded-xl bg-slate-50 px-6 py-14 text-center">
            <Package className="w-7 h-7 text-slate-400 mx-auto mb-3" />
            <p className="text-base font-semibold text-slate-900">No items listed yet</p>
            <p className="mt-1 text-sm text-slate-500">
              This vendor has not published any products or services yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={setSelectedProduct}
                onQuickAdd={(p) => {
                  addItem(p, 1);
                  showToast(`Added ${p.name} to cart.`, 'success');
                }}
              />
            ))}
          </div>
        )}
      </section>

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(p, q) => {
          addItem(p, q);
          showToast(`Added ${q} × ${p.name} to cart.`, 'success');
          openDrawer();
        }}
      />
    </main>
  );
}
