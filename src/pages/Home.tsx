import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckSquare, MapPin, Search, ShieldCheck, ShoppingBag, Sparkles, Store as StoreIcon } from 'lucide-react';
import { HolidayEffects } from '../components/HolidayEffects';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { SafeImage } from '../components/SafeImage';
import { StatusBadge } from '../components/StatusBadge';
import { VerifiedStoreBadge } from '../components/VerifiedStoreBadge';
import { VaraView } from '../components/vara-view/VaraView';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { firebaseConfigMissing, getFriendlyErrorMessage } from '../firebase';
import {
  seedSampleMarketplace,
  subscribeApprovedStores,
  subscribeProducts,
} from '../services/db';
import type { Product, Store } from '../types';
import type { VaraPin } from '../types/varaView';
import type { HolidayTheme } from '../utils/holidayTheme';
import { isStoreVerified } from '../utils/escrow';
import { VARA_IMAGES, formatNaira } from '../utils/format';

type CategoryFilter =
  | 'All'
  | 'Gadgets'
  | 'Skincare & Cosmetics'
  | 'Services'
  | 'Independent Sellers';

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Gadgets',
  'Skincare & Cosmetics',
  'Services',
  'Independent Sellers',
];

function matchesCategoryFilter(
  category: string,
  filter: CategoryFilter,
  textBlob = ''
): boolean {
  if (filter === 'All') return true;
  if (filter === 'Gadgets') return category === 'Gadgets';
  if (filter === 'Skincare & Cosmetics') return category === 'Cosmetics';
  if (filter === 'Services') return category === 'Services';
  if (filter === 'Independent Sellers') {
    const lower = textBlob.toLowerCase();
    return (
      category === 'Services' ||
      lower.includes('independent') ||
      lower.includes('solo') ||
      lower.includes('studio') ||
      lower.includes('freelance') ||
      lower.includes('on-demand')
    );
  }
  return true;
}

interface HomeProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  refreshTick: number;
  onDataSeeded?: () => void;
  holidayTheme?: HolidayTheme | null;
}

export function Home({
  searchQuery,
  onSearchChange,
  refreshTick,
  onDataSeeded,
  holidayTheme = null,
}: HomeProps) {
  const { user, profile, isUserAdmin } = useAuth();
  const { addItem, addItems, openDrawer, syncWithLiveProducts } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stores, setStores] = useState<Store[]>([]);
  const [rawProducts, setRawProducts] = useState<Product[]>([]);
  const [storesReady, setStoresReady] = useState(false);
  const [productsReady, setProductsReady] = useState(false);
  const [loading, setLoading] = useState<boolean>(!firebaseConfigMissing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [seeding, setSeeding] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  // Real-time Firestore subscriptions so Admin/vendor updates & deletions sync live across devices
  useEffect(() => {
    if (firebaseConfigMissing) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    setStoresReady(false);
    setProductsReady(false);

    let gotStores = false;
    let gotProducts = false;
    const finishIfReady = () => {
      if (gotStores && gotProducts) {
        setLoading(false);
      }
    };

    const handleSubError = (error: unknown) => {
      const msg = getFriendlyErrorMessage(error, 'Could not sync live marketplace catalog.');
      setLoadError(msg);
      setLoading(false);
      showToast(msg, 'error');
    };

    const unsubStores = subscribeApprovedStores((approvedStores) => {
      setStores(approvedStores);
      setStoresReady(true);
      gotStores = true;
      finishIfReady();
    }, handleSubError);

    const unsubProducts = subscribeProducts(
      (allProducts) => {
        setRawProducts(allProducts);
        setProductsReady(true);
        gotProducts = true;
        finishIfReady();
      },
      handleSubError,
      100
    );

    return () => {
      unsubStores();
      unsubProducts();
    };
  }, [refreshTick, retryTick, showToast]);

  const products = useMemo(() => {
    const approvedIds = new Set(stores.map((s) => s.id));
    return rawProducts.filter((p) => approvedIds.has(p.storeId));
  }, [rawProducts, stores]);

  // Keep Cart aware of live deletions, price edits, and stock updates
  useEffect(() => {
    if (!storesReady || !productsReady) return;
    syncWithLiveProducts(products);
  }, [products, storesReady, productsReady, syncWithLiveProducts]);

  // Close open product modal or prune bulk selection if a product is deleted live
  useEffect(() => {
    if (!productsReady) return;
    const validIds = new Set(products.filter((p) => p.isAvailable && p.stock > 0).map((p) => p.id));
    setSelectedProductIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
    setSelectedProduct((curr) => {
      if (!curr) return null;
      const live = products.find((p) => p.id === curr.id);
      if (!live) {
        showToast('This listing is no longer available.', 'info');
        return null;
      }
      return live;
    });
  }, [products, productsReady, showToast]);

  const filteredStores = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stores.filter((store) => {
      const textBlob = `${store.name} ${store.description} ${store.location}`;
      const matchesCat = matchesCategoryFilter(store.category, activeCategory, textBlob);
      const matchesQuery =
        !q ||
        textBlob.toLowerCase().includes(q) ||
        store.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [stores, activeCategory, searchQuery]);

  const storeMap = useMemo(() => new Map(stores.map((s) => [s.id, s])), [stores]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const parentStore = storeMap.get(product.storeId);
      const textBlob = `${product.name} ${product.description} ${product.storeName} ${parentStore?.description || ''} ${parentStore?.location || ''}`;
      const matchesCat = matchesCategoryFilter(product.category, activeCategory, textBlob);
      const matchesQuery =
        !q ||
        textBlob.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, storeMap, activeCategory, searchQuery]);

  const handleQuickAdd = (product: Product) => {
    addItem(product, 1);
    showToast(`Added ${product.name} to cart.`, 'success');
  };

  const handleToggleProductSelect = (product: Product) => {
    if (!product.isAvailable || product.stock <= 0) return;
    setMultiSelectMode(true);
    setSelectedProductIds((prev) =>
      prev.includes(product.id) ? prev.filter((id) => id !== product.id) : [...prev, product.id]
    );
  };

  const selectedProducts = useMemo(
    () =>
      products.filter(
        (p) => selectedProductIds.includes(p.id) && p.isAvailable && p.stock > 0
      ),
    [products, selectedProductIds]
  );

  const selectedProductsTotal = useMemo(
    () => selectedProducts.reduce((sum, p) => sum + p.price, 0),
    [selectedProducts]
  );

  const handleAddSelectedToCart = () => {
    if (selectedProducts.length === 0) return;
    addItems(selectedProducts);
    showToast(
      `Added ${selectedProducts.length} ${selectedProducts.length === 1 ? 'item' : 'items'} to cart.`,
      'success'
    );
    setSelectedProductIds([]);
    setMultiSelectMode(false);
    openDrawer();
  };

  const handleBuySelectedNow = () => {
    if (selectedProducts.length === 0) return;
    addItems(selectedProducts);
    setSelectedProductIds([]);
    setMultiSelectMode(false);
    navigate('/checkout');
  };

  const handleModalAdd = (product: Product, quantity: number) => {
    addItem(product, quantity);
    showToast(`Added ${quantity} × ${product.name} to cart.`, 'success');
    openDrawer();
  };

  const handleFilterFromPin = (pin: VaraPin) => {
    if (pin.category === 'service') {
      setActiveCategory('Services');
      onSearchChange('');
    } else if (pin.category === 'seller') {
      setActiveCategory('Independent Sellers');
      onSearchChange('');
    } else if (pin.searchHint) {
      setActiveCategory('All');
      onSearchChange(pin.searchHint);
    } else {
      setActiveCategory('All');
      onSearchChange('');
    }
    showToast(`Showing listings matching ${pin.name}.`, 'info');
    const target = document.getElementById('catalog');
    if (target) {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const handleInlineSeed = async () => {
    if (!user || !isUserAdmin) {
      showToast('Unauthorized access', 'error');
      return;
    }
    setSeeding(true);
    try {
      const res = await seedSampleMarketplace({
        uid: user.uid,
        name: profile?.name || user.displayName || 'Vara Member',
        email: user.email || '',
      });
      showToast(`Seeded ${res.stores} sellers and ${res.products} listings.`, 'success');
      onDataSeeded?.();
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to seed catalog.'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <main className={selectedProducts.length > 0 ? 'pb-44 md:pb-32' : 'pb-28 md:pb-24'}>
      {/* Compact High-Contrast Hero — keeps search, filters & listings above the fold */}
      <section
        style={
          holidayTheme
            ? {
                borderBottomColor: 'color-mix(in srgb, var(--holiday-primary) 45%, #0D0D0D)',
              }
            : undefined
        }
        className="relative overflow-hidden bg-[#0D0D0D] text-white border-b-[1.5px] border-[#0D0D0D]"
      >
        {/* Gentle low-opacity holiday radial tint strictly behind hero content */}
        {holidayTheme && (
          <>
            <div
              aria-hidden="true"
              style={{ background: holidayTheme.backdropTint }}
              className="absolute inset-0 pointer-events-none opacity-35"
            />
            <HolidayEffects theme={holidayTheme} scope="hero" />
          </>
        )}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#C8FF00] text-[#0D0D0D] text-xs font-extrabold rounded-md">
                  <ShieldCheck className="w-3.5 h-3.5 stroke-[2.4]" />
                  <span>Verified marketplace</span>
                </div>
                {holidayTheme && (
                  <div
                    style={{
                      background: holidayTheme.bannerBg,
                      color: holidayTheme.bannerTextColor,
                      borderColor: 'color-mix(in srgb, var(--holiday-primary) 48%, transparent)',
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-md border"
                  >
                    <span aria-hidden="true">{holidayTheme.badgeEmoji}</span>
                    <span>{holidayTheme.shortLabel}</span>
                  </div>
                )}
              </div>

              <h1
                className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-extrabold tracking-[-0.035em] leading-[1.04] text-white"
                style={{ textWrap: 'balance' }}
              >
                Find it. Trust it. Own it.
              </h1>

              <p className="mt-2.5 text-sm sm:text-base text-[#D4D4D4] leading-relaxed max-w-xl">
                Shop products, book services, and buy directly from verified stores and independent
                sellers—all in one place.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href="#catalog"
                  className="vara-btn-accent inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold rounded-lg"
                >
                  <span>Explore Marketplace</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </a>
                <a
                  href="#sellers"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-transparent border-[1.5px] border-white/40 rounded-lg hover:border-[#C8FF00] hover:text-[#C8FF00] transition-colors"
                >
                  <span>Browse Sellers</span>
                </a>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-[#A3A3A3]">
                <span>Verified sellers & pros</span>
                <span aria-hidden="true" className="text-[#C8FF00]">·</span>
                <span>Products & services</span>
                <span aria-hidden="true" className="text-[#C8FF00]">·</span>
                <span>Direct Naira checkout</span>
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-5">
              <div
                style={
                  holidayTheme
                    ? {
                        borderColor: 'color-mix(in srgb, var(--holiday-primary) 50%, #262626)',
                      }
                    : undefined
                }
                className="relative h-52 rounded-xl overflow-hidden border-[1.5px] border-[#C8FF00] bg-[#1F1F1F]"
              >
                <SafeImage
                  src={VARA_IMAGES.hero}
                  alt="Curated essentials from verified sellers including headphones, laptop, power bank, and skincare"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Bold Category Filter Bar (Immediately above the fold!) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6">
        <div className="flex flex-col gap-3 pb-5 border-b-[1.5px] border-[#0D0D0D]/15">
          {/* Mobile/Tablet Search Input */}
          <div className="relative lg:hidden w-full">
            <Search className="w-4 h-4 text-[#0D0D0D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products, services, or sellers..."
              aria-label="Search products, services, or sellers"
              className="w-full h-11 pl-10 pr-4 text-sm font-semibold bg-white border-[1.5px] border-[#0D0D0D] shadow-[2px_2px_0px_#0D0D0D] rounded-lg text-[#0D0D0D] placeholder:text-[#737373] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Bold Interactive Category Filter Chips */}
            <div
              className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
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
                    className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-lg border-[1.5px] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D] shadow-[2px_2px_0px_#0D0D0D]'
                        : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/30 hover:border-[#0D0D0D]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <p className="hidden lg:block text-xs font-bold text-[#525252] tabular-nums">
              {filteredStores.length} {filteredStores.length === 1 ? 'seller' : 'sellers'} ·{' '}
              {filteredProducts.length} {filteredProducts.length === 1 ? 'listing' : 'listings'}
            </p>
          </div>
        </div>
      </section>

      {/* Featured Verified Sellers */}
      <section id="sellers" className="max-w-7xl mx-auto px-4 sm:px-6 pt-7">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D0D0D] tracking-tight">
              Verified Sellers & Studios
            </h2>
            <p className="mt-0.5 text-sm text-[#525252]">
              Stores, service pros, and independent merchants vetted for quality.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white border-[1.5px] border-[#0D0D0D]/20 rounded-xl overflow-hidden"
              >
                <div className="aspect-[16/9] bg-[#EAE6DC] animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-40 bg-[#EAE6DC] rounded animate-pulse" />
                  <div className="h-4 w-full bg-[#EAE6DC] rounded animate-pulse" />
                  <div className="h-4 w-2/3 bg-[#EAE6DC] rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="border-[1.5px] border-[#0D0D0D] shadow-[4px_4px_0px_#0D0D0D] rounded-xl bg-white px-6 py-10 text-center">
            <h3 className="text-lg font-extrabold text-[#0D0D0D]">
              Unable to reach the database
            </h3>
            <p className="mt-1.5 text-sm text-[#525252] max-w-md mx-auto">{loadError}</p>
            <button
              type="button"
              onClick={() => setRetryTick((n) => n + 1)}
              className="vara-btn-accent mt-5 px-5 py-2.5 text-sm font-extrabold rounded-lg cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : filteredStores.length === 0 ? (
          <div className="border-[1.5px] border-[#0D0D0D] shadow-[4px_4px_0px_#0D0D0D] rounded-xl bg-white px-6 py-10 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] text-[#0D0D0D] mb-4">
              {stores.length === 0 ? <Sparkles className="w-6 h-6" /> : <StoreIcon className="w-6 h-6" />}
            </div>
            <h3 className="text-lg font-extrabold text-[#0D0D0D]">
              {stores.length === 0
                ? 'No verified sellers or services yet'
                : 'No matching sellers found'}
            </h3>
            <p className="mt-1.5 text-sm text-[#525252] max-w-md mx-auto">
              {stores.length === 0
                ? isUserAdmin
                  ? 'Seed the sample marketplace with 3 verified sellers and 12 products & services to explore every flow right away.'
                  : 'New verified stores and independent sellers are being onboarded. Check back soon.'
                : 'Try clearing your search term or selecting another category chip.'}
            </p>
            {stores.length === 0 ? (
              isUserAdmin ? (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleInlineSeed}
                    disabled={seeding}
                    className="vara-btn-accent px-5 py-2.5 text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer"
                  >
                    {seeding ? 'Seeding...' : 'Seed 3 Verified Sellers & 12 Listings'}
                  </button>
                </div>
              ) : null
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  onSearchChange('');
                }}
                className="mt-5 px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#C8FF00] cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {filteredStores.map((store) => (
              <Link
                key={store.id}
                to={`/store/${store.id}`}
                className="vara-card group flex flex-col rounded-xl overflow-hidden"
              >
                <div className="relative aspect-[16/9] bg-[#EAE6DC] border-b-[1.5px] border-[#0D0D0D] overflow-hidden">
                  <SafeImage
                    src={store.bannerUrl}
                    alt={`${store.name} storefront`}
                    fallbackLabel={store.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0D0D0D]">
                      {store.category === 'Cosmetics' ? 'Skincare & Cosmetics' : store.category}
                    </span>
                    <StatusBadge status={store.isOpen ? 'open' : 'closed'} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <h3 className="text-lg font-extrabold text-[#0D0D0D] group-hover:underline decoration-2 underline-offset-2">
                      {store.name}
                    </h3>
                    {isStoreVerified(store) && <VerifiedStoreBadge compact />}
                  </div>
                  <p className="mt-1.5 text-sm text-[#525252] line-clamp-2 flex-1">
                    {store.description}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#0D0D0D]/15 flex items-center justify-between text-xs text-[#525252]">
                    <span className="inline-flex items-center gap-1 truncate font-medium">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#0D0D0D]" />
                      <span className="truncate">{store.location}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-extrabold text-[#0D0D0D] shrink-0 ml-2">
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

      {/* Featured Products & Services Grid */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D0D0D] tracking-tight">
              Featured Products & Services
            </h2>
            <p className="mt-0.5 text-sm text-[#525252]">
              Mix items from multiple sellers in one seamless Naira checkout.
            </p>
          </div>
          {filteredProducts.some((p) => p.isAvailable && p.stock > 0) && (
            <button
              type="button"
              onClick={() => {
                setMultiSelectMode((prev) => {
                  if (prev) setSelectedProductIds([]);
                  return !prev;
                });
              }}
              aria-pressed={multiSelectMode}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-lg border-[1.5px] transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                multiSelectMode
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                  : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/30 hover:border-[#0D0D0D]'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{multiSelectMode ? 'Done selecting' : 'Select multiple'}</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white border-[1.5px] border-[#0D0D0D]/20 rounded-xl overflow-hidden"
              >
                <div className="aspect-[4/3] bg-[#EAE6DC] animate-pulse" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-24 bg-[#EAE6DC] rounded animate-pulse" />
                  <div className="h-4 w-full bg-[#EAE6DC] rounded animate-pulse" />
                  <div className="h-5 w-20 bg-[#EAE6DC] rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="border-[1.5px] border-[#0D0D0D] shadow-[3px_3px_0px_#0D0D0D] rounded-xl bg-white px-6 py-12 text-center">
            <p className="text-base font-extrabold text-[#0D0D0D]">
              {products.length === 0
                ? 'No listings here yet'
                : 'No listings match your filter'}
            </p>
            <p className="mt-1.5 text-sm text-[#525252] max-w-md mx-auto">
              {products.length === 0
                ? 'No listings here yet — check back soon or list the first item.'
                : 'Try a different keyword or select another category chip.'}
            </p>
            {(searchQuery || activeCategory !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  onSearchChange('');
                }}
                className="mt-4 min-h-[44px] px-5 py-2 text-sm font-bold text-[#0D0D0D] bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] rounded-lg cursor-pointer"
              >
                Show All Listings
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={setSelectedProduct}
                onQuickAdd={handleQuickAdd}
                selectionMode={multiSelectMode}
                isSelected={selectedProductIds.includes(product.id)}
                onToggleSelect={handleToggleProductSelect}
                showSeedBadge={isUserAdmin}
                isStoreVerified={isStoreVerified(storeMap.get(product.storeId))}
              />
            ))}
          </div>
        )}
      </section>

      <VaraView onFilterListings={handleFilterFromPin} />

      {/* Sticky Mobile-Safe Bulk Buy Bar (cleanly above bottom nav at z-40) */}
      {selectedProducts.length > 0 && (
        <div
          role="region"
          aria-label="Bulk add or buy selected items"
          className="fixed bottom-16 md:bottom-5 inset-x-0 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 z-40 md:w-[calc(100%-2rem)] md:max-w-xl bg-[#0D0D0D] text-white border-t-[1.5px] md:border-[1.5px] border-emerald-500 shadow-lg shadow-emerald-500/20 md:rounded-xl px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-vara-fade"
        >
          <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0">
            <span className="text-xs sm:text-sm font-extrabold tabular-nums truncate">
              {selectedProducts.length}{' '}
              {selectedProducts.length === 1 ? 'item' : 'items'} selected • Total{' '}
              {formatNaira(selectedProductsTotal)}
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedProductIds([]);
                setMultiSelectMode(false);
              }}
              className="sm:hidden text-xs font-bold text-[#D4D4D4] hover:text-white active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              Clear
            </button>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSelectedProductIds([]);
                setMultiSelectMode(false);
              }}
              className="hidden sm:inline-flex min-h-[40px] items-center px-2.5 py-1.5 text-xs font-bold text-[#D4D4D4] hover:text-white active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleAddSelectedToCart}
              className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-emerald-600 border border-emerald-400 rounded-lg hover:bg-emerald-500 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Add {selectedProducts.length} to cart</span>
            </button>
            <button
              type="button"
              onClick={handleBuySelectedNow}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-[#0D0D0D] bg-[#C8FF00] border border-[#0D0D0D] rounded-lg hover:bg-[#B9EE00] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Buy {selectedProducts.length} now</span>
            </button>
          </div>
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleModalAdd}
      />
    </main>
  );
}
