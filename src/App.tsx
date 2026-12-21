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
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {firebaseConfigMissing && (
        <div
          role="alert"
          className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs sm:text-sm text-amber-900 flex items-center justify-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Firebase configuration is missing. Set your <code>VITE_FIREBASE_*</code> environment
            variables or complete Firebase setup to enable live data.
          </span>
        </div>
      )}

      <Navbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <div className="flex-1">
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
              <main className="max-w-lg mx-auto px-4 py-24 text-center">
                <h1 className="text-2xl font-bold text-slate-900">Page not found</h1>
                <p className="mt-2 text-sm text-slate-500">
                  The page you requested does not exist on Project Vara.
                </p>
                <Link
                  to="/"
                  className="mt-6 inline-block px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                >
                  Return Home
                </Link>
              </main>
            }
          />
        </Routes>
      </div>

      <footer className="border-t border-slate-200 bg-slate-50 pb-20 md:pb-8 pt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-900">Project Vara</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Verified Campus Marketplace Blueprint</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/" className="hover:text-slate-900">Marketplace</Link>
            <Link to="/orders" className="hover:text-slate-900">Orders</Link>
            <Link to="/vendor" className="hover:text-slate-900">Vendor Portal</Link>
            <Link to="/admin" className="hover:text-slate-900">Admin</Link>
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
