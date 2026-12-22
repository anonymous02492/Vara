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
          showToast(getFriendlyErrorMessage(error, 'Failed to load seller details.'), 'error');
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8 pb-28 md:pb-24">
        <div className="h-56 sm:h-72 bg-[#EAE6DC] rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 bg-[#EAE6DC] rounded-xl animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  if (!store) {
    return (
      <main className="max-w-xl mx-auto px-4 py-20 text-center pb-28">
        <h1 className="text-2xl font-extrabold text-[#0D0D0D]">Seller not found</h1>
        <p className="mt-2 text-sm text-[#525252]">
          This seller profile may be suspended or unavailable.
        </p>
        <Link
          to="/"
          className="vara-btn-accent mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Explore Marketplace</span>
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-24">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0D0D0D] hover:underline mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>All Sellers</span>
      </Link>

      {/* Seller Header Banner */}
      <section className="border-[1.5px] border-[#0D0D0D] shadow-[4px_4px_0px_#0D0D0D] rounded-xl overflow-hidden bg-white">
        <div className="relative h-48 sm:h-64 bg-[#EAE6DC] border-b-[1.5px] border-[#0D0D0D]">
          <SafeImage
            src={store.bannerUrl}
            alt={store.name}
            fallbackLabel={store.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/85 via-[#0D0D0D]/30 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
            <div className="text-white">
              <p className="text-xs font-extrabold text-[#C8FF00]">
                {store.category === 'Cosmetics' ? 'Skincare & Cosmetics' : store.category}
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">{store.name}</h1>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#E5E5E5]">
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
        <div className="p-5 sm:p-6">
          <p className="text-sm sm:text-base text-[#3F3F46] max-w-3xl leading-relaxed">
            {store.description}
          </p>
        </div>
      </section>

      {/* Listings */}
      <section className="mt-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-extrabold text-[#0D0D0D] tabular-nums">
            Listings ({products.length})
          </h2>
        </div>

        {products.length === 0 ? (
          <div className="border-[1.5px] border-[#0D0D0D] rounded-xl bg-white px-6 py-14 text-center">
            <Package className="w-7 h-7 text-[#0D0D0D] mx-auto mb-3" />
            <p className="text-base font-extrabold text-[#0D0D0D]">No listings yet</p>
            <p className="mt-1 text-sm text-[#525252]">
              This seller has not published any products or services yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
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
