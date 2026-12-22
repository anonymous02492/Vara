import { useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { DevToolsBar } from './components/DevToolsBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastContainer } from './components/Toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { firebaseConfigMissing } from './firebase';
import { AdminDashboard } from './pages/AdminDashboard';
import { Auth } from './pages/Auth';
import { Checkout } from './pages/Checkout';
import { Home } from './pages/Home';
import { OrderHistory } from './pages/OrderHistory';
import { StoreProfile } from './pages/StoreProfile';
import { VendorDashboard } from './pages/VendorDashboard';

function MarketplaceShell() {
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex flex-col bg-[#F7F5F0] text-[#0D0D0D]">
      {firebaseConfigMissing && (
        <div
          role="alert"
          className="bg-[#FFF3CD] border-b-[1.5px] border-[#0D0D0D] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0D0D0D] flex items-center justify-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Firebase configuration is missing. Set your <code>VITE_FIREBASE_*</code> environment
            variables or complete Firebase setup to enable live data.
          </span>
        </div>
      )}

      <Navbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <div className="flex-1 w-full overflow-x-hidden">
        <Routes>
          <Route
            path="/"
            element={
              <Home
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                refreshTick={refreshTick}
                onDataSeeded={() => setRefreshTick((n) => n + 1)}
              />
            }
          />
          <Route path="/store/:storeId" element={<StoreProfile />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <OrderHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor"
            element={
              <ProtectedRoute allowedRoles={['vendor', 'admin']}>
                <VendorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/auth" element={<Auth />} />
          <Route
            path="*"
            element={
              <main className="max-w-lg mx-auto px-4 py-24 text-center pb-28">
                <h1 className="text-2xl font-extrabold text-[#0D0D0D]">Page not found</h1>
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

      <footer className="border-t-[1.5px] border-[#0D0D0D] bg-[#0D0D0D] text-white pb-24 md:pb-10 pt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-base font-extrabold tracking-tight text-white">Vara</span>
            <span className="w-2 h-2 rounded-full bg-[#C8FF00]" aria-hidden="true" />
            <span className="text-[#A3A3A3]">Verified Marketplace for Products & Services</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-bold text-[#D4D4D4]">
            <Link to="/" className="hover:text-[#C8FF00]">Marketplace</Link>
            <Link to="/orders" className="hover:text-[#C8FF00]">Orders</Link>
            <Link to="/vendor" className="hover:text-[#C8FF00]">Vendor Portal</Link>
            <Link to="/admin" className="hover:text-[#C8FF00]">Admin</Link>
          </div>
        </div>
      </footer>

      <CartDrawer />
      <DevToolsBar onDataSeeded={() => setRefreshTick((n) => n + 1)} />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <MarketplaceShell />
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
