import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Search, ShieldCheck, Store as StoreIcon } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { SafeImage } from '../components/SafeImage';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { firebaseConfigMissing, getFriendlyErrorMessage } from '../firebase';
import { listApprovedStores, listProducts, seedSampleMarketplace } from '../services/db';
import type { Product, Store, StoreCategory } from '../types';
import { VARA_IMAGES } from '../utils/format';

type CategoryFilter = 'All' | StoreCategory;
const CATEGORIES: CategoryFilter[] = ['All', 'Gadgets', 'Cosmetics', 'Services'];

interface HomeProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  refreshTick: number;
  onDataSeeded?: () => void;
}

export function Home({ searchQuery, onSearchChange, refreshTick, onDataSeeded }: HomeProps) {
  const { user, profile } = useAuth();
  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();

  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(!firebaseConfigMissing);
  const [seeding, setSeeding] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (firebaseConfigMissing) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadMarketplace() {
      setLoading(true);
      try {
        const [approvedStores, allProducts] = await Promise.all([
          listApprovedStores(),
          listProducts(100),
        ]);
        if (!cancelled) {
          setStores(approvedStores);
          // Only show products belonging to currently approved stores
          const approvedIds = new Set(approvedStores.map((s) => s.id));
          setProducts(allProducts.filter((p) => approvedIds.has(p.storeId)));
        }
      } catch (error) {
        if (!cancelled) {
          showToast(getFriendlyErrorMessage(error, 'Could not load marketplace catalog.'), 'error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadMarketplace();
    return () => {
      cancelled = true;
    };
  }, [refreshTick, showToast]);

  const filteredStores = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stores.filter((store) => {
      const matchesCat = activeCategory === 'All' || store.category === activeCategory;
      const matchesQuery =
        !q ||
        store.name.toLowerCase().includes(q) ||
        store.category.toLowerCase().includes(q) ||
        store.location.toLowerCase().includes(q) ||
        store.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [stores, activeCategory, searchQuery]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCat = activeCategory === 'All' || product.category === activeCategory;
      const matchesQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.storeName.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, activeCategory, searchQuery]);

  const handleQuickAdd = (product: Product) => {
    addItem(product, 1);
    showToast(`Added ${product.name} to cart.`, 'success');
  };

  const handleModalAdd = (product: Product, quantity: number) => {
    addItem(product, quantity);
    showToast(`Added ${quantity} × ${product.name} to cart.`, 'success');
    openDrawer();
  };

  const handleInlineSeed = async () => {
    if (!user) {
      showToast('Please sign in first to seed the campus catalog.', 'error');
      return;
    }
    setSeeding(true);
    try {
      const res = await seedSampleMarketplace({
        uid: user.uid,
        name: profile?.name || user.displayName || 'Campus User',
        email: user.email || '',
      });
      showToast(`Seeded ${res.stores} stores and ${res.products} products.`, 'success');
      onDataSeeded?.();
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to seed catalog.'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <main className="pb-24 md:pb-16">
      {/* Editorial Hero Section */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-emerald-700 tracking-wide">
                Verified campus marketplace
              </p>
              <h1
                className="mt-3 text-[clamp(2rem,3.8vw,3.25rem)] font-bold text-slate-900 tracking-tight leading-[1.08]"
                style={{ textWrap: 'balance' }}
              >
                Trusted physical stores near campus, delivered to your hall.
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                Shop tested gadgets, authentic skincare, and same-day academic services from
                approved local vendors. Pay once in Naira with free counter pickup or flat-rate
                campus delivery.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-emerald-700 transition-colors"
                >
                  <span>Browse Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#stores"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <span>Explore Stores</span>
                </a>
              </div>

              {/* Trust Strip */}
              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>Admin-approved stores</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-500" />
                  <span>Pickup at Main Gate & Union</span>
                </span>
                <span className="font-mono text-slate-700">₦1,000 flat campus delivery</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-200">
                <SafeImage
                  src={VARA_IMAGES.hero}
                  alt="Curated modern campus essentials including headphones, laptop, power bank, skincare, and notebook"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search (Mobile/Tablet) & Category Filter Toolbar */}
      <section id="stores" className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          {/* Interactive Category Segmented Filter */}
          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto"
            role="tablist"
            aria-label="Filter by category"
          >
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(category)}
                  className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Mobile/Tablet Search Input */}
          <div className="relative lg:hidden w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products or stores..."
              aria-label="Search products or stores"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <p className="hidden lg:block text-xs text-slate-500 tabular-nums">
            Showing {filteredStores.length} {filteredStores.length === 1 ? 'store' : 'stores'} ·{' '}
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
          </p>
        </div>
      </section>

      {/* Featured Verified Stores */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Featured Verified Stores
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Physical campus-adjacent merchants reviewed and approved by Project Vara.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="aspect-[16/9] bg-slate-100 animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-40 bg-slate-100 rounded animate-pulse" />
                  <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
                  <div className="h-4 w-2/3 bg-slate-100 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredStores.length === 0 ? (
          <div className="border border-slate-200 rounded-xl bg-slate-50 px-6 py-12 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-white border border-slate-200 text-slate-400 mb-4">
              <StoreIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              {stores.length === 0 ? 'No verified stores published yet' : 'No matching stores found'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              {stores.length === 0
                ? 'Sign in and seed the 3 sample campus stores using Dev Tools below (or the button here) to populate the marketplace.'
                : 'Try clearing your search filter or switching categories.'}
            </p>
            {stores.length === 0 ? (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {user ? (
                  <button
                    type="button"
                    onClick={handleInlineSeed}
                    disabled={seeding}
                    className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
                  >
                    {seeding ? 'Seeding...' : 'Seed 3 Sample Stores & 12 Products'}
                  </button>
                ) : (
                  <Link
                    to="/auth"
                    className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                  >
                    Sign In to Seed Data
                  </Link>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  onSearchChange('');
                }}
                className="mt-5 px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredStores.map((store) => (
              <Link
                key={store.id}
                to={`/store/${store.id}`}
                className="group flex flex-col bg-white border border-slate-200 rounded-lg overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300"
              >
                <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                  <SafeImage
                    src={store.bannerUrl}
                    alt={`${store.name} storefront`}
                    fallbackLabel={store.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-emerald-700">{store.category}</span>
                    <StatusBadge status={store.isOpen ? 'open' : 'closed'} />
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    {store.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 flex-1">
                    {store.description}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{store.location}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-900 shrink-0 ml-2">
                      Visit
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Popular Products Grid */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Popular Products & Services
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Combine items from multiple stores into a single checkout.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="aspect-[4/3] bg-slate-100 animate-pulse" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-24 bg-slate-100 rounded animate-pulse" />
                  <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
                  <div className="h-5 w-20 bg-slate-100 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="border border-slate-200 rounded-xl bg-slate-50 px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-900">No products match your search</p>
            <p className="mt-1 text-sm text-slate-500">
              Try a different keyword or select another category tab.
            </p>
            {(searchQuery || activeCategory !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  onSearchChange('');
                }}
                className="mt-4 px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Show All Products
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={setSelectedProduct}
                onQuickAdd={handleQuickAdd}
              />
            ))}
          </div>
        )}
      </section>

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleModalAdd}
      />
    </main>
  );
}
