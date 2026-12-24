import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AlertTriangle, MailWarning } from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { CartDrawer } from './components/CartDrawer';
import { DevToolsBar } from './components/DevToolsBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HolidayBanner } from './components/HolidayBanner';
import { HolidayEffects } from './components/HolidayEffects';
import { LocationBadge } from './components/LocationBadge';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { TermsGate } from './components/TermsGate';
import { ToastContainer } from './components/Toast';
import { AdminSeedProvider } from './context/AdminSeedContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { LocationProvider } from './context/LocationContext';
import { ToastProvider, useToast } from './context/ToastContext';
import {
  TERMS_STORAGE_KEY,
  readTermsAcceptance,
  saveTermsAcceptance,
  type TermsAcceptanceRecord,
} from './data/varaTerms';
import { firebaseConfigMissing, getFriendlyErrorMessage } from './firebase';
import { useHolidayTheme } from './hooks/useHolidayTheme';
import { AdminDashboard } from './pages/AdminDashboard';
import { Auth } from './pages/Auth';
import { Checkout } from './pages/Checkout';
import { Home } from './pages/Home';
import { OrderHistory } from './pages/OrderHistory';
import { StoreProfile } from './pages/StoreProfile';
import { VendorDashboard } from './pages/VendorDashboard';

function VerificationBanner() {
  const { user, isEmailVerified, resendVerificationEmail, refreshVerificationStatus } = useAuth();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  if (!user || isEmailVerified) return null;

  const handleRefresh = async () => {
    setBusy(true);
    try {
      const ok = await refreshVerificationStatus();
      showToast(
        ok ? 'Email verified! Full access unlocked.' : 'Not verified yet. Check your inbox first.',
        ok ? 'success' : 'info'
      );
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not refresh status.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    try {
      await resendVerificationEmail();
      showToast('Verification email resent.', 'success');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to resend email.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="status"
      className="bg-[#0A0A0A] text-[#F7F5F0] border-b border-[#C8FF00] px-4 py-2.5"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2">
          <MailWarning className="w-4 h-4 text-[#C8FF00] shrink-0" />
          <span>
            Verify <strong>{user.email}</strong> to unlock checkout and seller tools.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleResend()}
            className="px-2.5 py-1 text-xs font-bold border border-white/30 rounded hover:border-[#C8FF00] hover:text-[#C8FF00] disabled:opacity-50 cursor-pointer"
          >
            Resend
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRefresh()}
            className="px-2.5 py-1 text-xs font-extrabold bg-[#C8FF00] text-[#0A0A0A] rounded hover:bg-[#B9EE00] disabled:opacity-50 cursor-pointer"
          >
            I've Verified
          </button>
        </div>
      </div>
    </div>
  );
}

function MarketplaceShell() {
  const { isUserAdmin } = useAuth();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [termsRecord, setTermsRecord] = useState<TermsAcceptanceRecord | null>(() =>
    readTermsAcceptance()
  );
  const [termsManualOpen, setTermsManualOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);

  const termsAccepted = Boolean(termsRecord?.accepted);

  // Sync Terms acceptance across tabs (e.g. clearing localStorage or revoking acceptance)
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === TERMS_STORAGE_KEY) {
        setTermsRecord(readTermsAcceptance());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Make the underlying marketplace shell inert while the Terms gate is locked
  useEffect(() => {
    const node = shellRef.current;
    if (!node) return;
    if (!termsAccepted) {
      node.setAttribute('inert', '');
    } else {
      node.removeAttribute('inert');
    }
  }, [termsAccepted]);

  const handleAcceptTerms = () => {
    const saved = saveTermsAcceptance();
    setTermsRecord(saved);
    setTermsManualOpen(false);
  };

  const {
    detectedHoliday,
    holidayTheme,
    decorationsDisabled,
    disableDecorations,
    restoreDecorations,
  } = useHolidayTheme(location.search);

  useEffect(() => {
    const root = document.documentElement;
    if (holidayTheme) {
      root.style.setProperty('--holiday-primary', holidayTheme.accentColor);
      root.style.setProperty('--holiday-secondary', holidayTheme.secondaryColor);
      root.style.setProperty('--holiday-accent', holidayTheme.accentColor);
      root.style.setProperty('--holiday-glow', holidayTheme.glowColor);
      root.dataset.holiday = holidayTheme.id;
    } else {
      root.style.removeProperty('--holiday-primary');
      root.style.removeProperty('--holiday-secondary');
      root.style.removeProperty('--holiday-accent');
      root.style.removeProperty('--holiday-glow');
      delete root.dataset.holiday;
    }
  }, [holidayTheme]);

  return (
    <>
      <div
        ref={shellRef}
        aria-hidden={!termsAccepted}
        className={`relative isolate min-h-screen w-full overflow-x-hidden flex flex-col bg-[#F7F5F0] text-[#0A0A0A] ${
          !termsAccepted ? 'pointer-events-none select-none' : ''
        }`}
      >
      {firebaseConfigMissing && (
        <div
          role="alert"
          className="relative z-50 bg-[#FFF3CD] border-b-[1.5px] border-[#0A0A0A] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0A0A0A] flex items-center justify-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Firebase configuration is missing. Set your <code>VITE_FIREBASE_*</code> environment
            variables or complete Firebase setup to enable live data.
          </span>
        </div>
      )}

      <HolidayEffects theme={holidayTheme} />
      <HolidayBanner theme={holidayTheme} onTurnOff={disableDecorations} />
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        holidayTheme={holidayTheme}
      />
      <div className="relative z-20">
        <VerificationBanner />
      </div>

      <div className="relative z-10 flex-1 w-full overflow-x-hidden">
        <Routes>
          <Route
            path="/"
            element={
              <Home
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                refreshTick={refreshTick}
                onDataSeeded={() => setRefreshTick((n) => n + 1)}
                holidayTheme={holidayTheme}
              />
            }
          />
          <Route path="/store/:storeId" element={<StoreProfile />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route
            path="/orders"
            element={
              <ProtectedRoute requireVerified={false}>
                <OrderHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor"
            element={
              <ProtectedRoute allowedRoles={['vendor', 'admin']} requireVerified>
                <VendorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/auth" element={<Auth />} />
          <Route
            path="*"
            element={
              <main className="max-w-lg mx-auto px-4 py-24 text-center pb-28">
                <h1 className="text-2xl font-extrabold text-[#0A0A0A]">Page not found</h1>
                <p className="mt-2 text-sm text-[#525252]">
                  The page you requested does not exist on Vara.
                </p>
                <Link
                  to="/"
                  className="vara-btn-accent mt-6 inline-block px-5 py-2.5 text-sm font-extrabold rounded-lg"
                >
                  Return Home
                </Link>
              </main>
            }
          />
        </Routes>
      </div>

      <footer className="relative z-10 border-t-[1.5px] border-[#0A0A0A] bg-[#0A0A0A] text-[#F7F5F0] pb-24 md:pb-10 pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5 text-xs">
          {/* Bottom Holiday Reset / Restore Strip */}
          {detectedHoliday && (
            <div
              role="region"
              aria-label="Holiday display preferences"
              className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-white/15"
            >
              {decorationsDisabled ? (
                <>
                  <p className="text-[#D4D4D4] font-medium">
                    Standard Vara view active
                  </p>
                  <button
                    type="button"
                    onClick={restoreDecorations}
                    className="text-[#C8FF00] font-bold underline underline-offset-4 hover:text-white transition-colors cursor-pointer"
                  >
                    Restore {detectedHoliday.name}
                  </button>
                </>
              ) : (
                <>
                  <p className="text-[#D4D4D4] flex items-center gap-1.5 flex-wrap">
                    <span aria-hidden="true">{detectedHoliday.badgeEmoji}</span>
                    <span>
                      Viewing <strong className="text-white">{detectedHoliday.name}</strong>{' '}
                      decorations — Want the standard Vara look?
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={disableDecorations}
                    className="px-3 py-1.5 rounded-md border border-white/25 bg-white/5 text-[#F7F5F0] font-bold hover:border-[#C8FF00] hover:text-[#C8FF00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Turn off decorations
                  </button>
                </>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex flex-col items-start gap-2.5 min-w-0">
              <div className="flex items-center gap-2 min-w-0 flex-nowrap">
                <Link to="/" aria-label="Vara home" className="flex items-center shrink-0">
                  <BrandLogo variant="footer" />
                </Link>
                <LocationBadge variant="footer" />
              </div>
              <p className="text-[#A3A3A3]">
                Verified Marketplace for Products & Services · © {new Date().getFullYear()} Vara
              </p>
            </div>
          <div className="flex flex-wrap items-center gap-5 font-bold text-[#D4D4D4]">
            <Link to="/" className="hover:text-[#C8FF00]">Marketplace</Link>
            <Link to="/orders" className="hover:text-[#C8FF00]">Orders</Link>
            <Link to="/vendor" className="hover:text-[#C8FF00]">Vendor Portal</Link>
            {isUserAdmin && (
              <Link to="/admin" className="hover:text-[#C8FF00]">Admin</Link>
            )}
            <button
              type="button"
              onClick={() => setTermsManualOpen(true)}
              className="hover:text-[#C8FF00] cursor-pointer"
            >
              Terms
            </button>
          </div>
          </div>
        </div>
      </footer>

      <CartDrawer />
      <DevToolsBar onDataSeeded={() => setRefreshTick((n) => n + 1)} />
      <ToastContainer />
    </div>

    <TermsGate
      accepted={termsAccepted}
      manualOpen={termsManualOpen}
      acceptedAt={termsRecord?.acceptedAt ?? null}
      onAccept={handleAcceptTerms}
      onCloseManual={() => setTermsManualOpen(false)}
    />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <LocationProvider>
            <AuthProvider>
              <AdminSeedProvider>
                <CartProvider>
                  <MarketplaceShell />
                </CartProvider>
              </AdminSeedProvider>
            </AuthProvider>
          </LocationProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
