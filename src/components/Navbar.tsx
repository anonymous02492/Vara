import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Home,
  LayoutDashboard,
  LogOut,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

export function Navbar({ searchQuery = '', onSearchChange }: NavbarProps) {
  const { user, profile, userRole, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const dashboardPath =
    userRole === 'admin' ? '/admin' : userRole === 'vendor' ? '/vendor' : '/orders';
  const dashboardLabel =
    userRole === 'admin' ? 'Admin' : userRole === 'vendor' ? 'Vendor' : 'Orders';

  const handleSearchInput = (value: string) => {
    if (onSearchChange) {
      onSearchChange(value);
      if (location.pathname !== '/') {
        navigate('/');
      }
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  const isHome = location.pathname === '/';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-700" aria-hidden="true" />
            <span>Vara</span>
          </Link>

          {/* Search input on desktop (single-row header convenience) */}
          {onSearchChange && (
            <div className="hidden lg:flex flex-1 max-w-md relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="Search gadgets, skincare, services..."
                aria-label="Search marketplace"
                className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-700 focus:outline-none transition-colors"
              />
            </div>
          )}

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${
                isHome ? 'text-slate-900' : ''
              }`}
            >
              Marketplace
            </Link>
            <Link
              to="/orders"
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${
                location.pathname === '/orders' ? 'text-slate-900' : ''
              }`}
            >
              Orders
            </Link>
            <Link
              to={dashboardPath}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${
                location.pathname === dashboardPath ? 'text-emerald-700' : ''
              }`}
            >
              {userRole === 'buyer' ? 'My Orders' : `${dashboardLabel} Portal`}
            </Link>
          </nav>

          {/* Zone 3: Cart & User Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={openDrawer}
              className="relative inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={`Open cart with ${itemCount} items`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-mono font-semibold text-white bg-emerald-700 rounded-md tabular-nums">
                  {itemCount}
                </span>
              )}
            </button>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-expanded={menuOpen}
                >
                  <UserIcon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {profile?.name || user.displayName || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {menuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-2 w-56 z-40 bg-white border border-slate-200 rounded-lg shadow-sm py-1.5">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {profile?.name || user.displayName || 'Campus User'}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                        <p className="mt-1 text-xs font-medium text-emerald-700 capitalize">
                          Role: {userRole}
                        </p>
                      </div>
                      <Link
                        to="/orders"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <Package className="w-4 h-4" />
                        <span>Order History</span>
                      </Link>
                      {(userRole === 'vendor' || userRole === 'admin') && (
                        <Link
                          to="/vendor"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <Store className="w-4 h-4" />
                          <span>Vendor Dashboard</span>
                        </Link>
                      )}
                      {userRole === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Admin Dashboard</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-700 hover:bg-rose-50 border-t border-slate-100 mt-1 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link
                to="/auth"
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation (stays compact to respect sticky cap) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 grid grid-cols-4 h-14"
        aria-label="Mobile navigation"
      >
        <Link
          to="/"
          className={`flex flex-col items-center justify-center text-[11px] font-medium gap-0.5 ${
            location.pathname === '/' ? 'text-emerald-700' : 'text-slate-600'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </Link>
        <Link
          to="/orders"
          className={`flex flex-col items-center justify-center text-[11px] font-medium gap-0.5 ${
            location.pathname === '/orders' ? 'text-emerald-700' : 'text-slate-600'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Orders</span>
        </Link>
        <button
          type="button"
          onClick={openDrawer}
          className="relative flex flex-col items-center justify-center text-[11px] font-medium gap-0.5 text-slate-600 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Cart{itemCount > 0 ? ` (${itemCount})` : ''}</span>
        </button>
        <Link
          to={user ? dashboardPath : '/auth'}
          className={`flex flex-col items-center justify-center text-[11px] font-medium gap-0.5 ${
            location.pathname === '/vendor' || location.pathname === '/admin'
              ? 'text-emerald-700'
              : 'text-slate-600'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>{user ? dashboardLabel : 'Sign In'}</span>
        </Link>
      </nav>
    </>
  );
}
