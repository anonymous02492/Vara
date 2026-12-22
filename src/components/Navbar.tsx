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
      <header className="sticky top-0 z-40 w-full bg-[#F7F5F0]/95 backdrop-blur border-b-[1.5px] border-[#0D0D0D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6 min-w-0">
          {/* Brand Wordmark (bold geometric display, zero tiny green dot) */}
          <Link
            to="/"
            className="text-2xl font-extrabold tracking-[-0.04em] text-[#0D0D0D] whitespace-nowrap shrink-0 flex items-center"
          >
            <span>Vara</span>
            <span className="text-[#0D0D0D] bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] w-2.5 h-2.5 rounded-full ml-1 inline-block" aria-hidden="true" />
          </Link>

          {/* Desktop Search Bar */}
          {onSearchChange && (
            <div className="hidden lg:flex flex-1 max-w-md relative min-w-0">
              <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="Search products, services, sellers..."
                aria-label="Search marketplace"
                className="w-full h-10 pl-9 pr-3 text-sm font-medium bg-white border-[1.5px] border-[#0D0D0D] rounded-lg text-[#0D0D0D] placeholder:text-[#737373] focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D] transition-shadow"
              />
            </div>
          )}

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[#3F3F46] shrink-0">
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 hover:text-[#0D0D0D] transition-colors ${
                isHome ? 'text-[#0D0D0D] underline decoration-[2.5px] decoration-[#C8FF00] underline-offset-4' : ''
              }`}
            >
              Marketplace
            </Link>
            <Link
              to="/orders"
              className={`whitespace-nowrap shrink-0 hover:text-[#0D0D0D] transition-colors ${
                location.pathname === '/orders'
                  ? 'text-[#0D0D0D] underline decoration-[2.5px] decoration-[#C8FF00] underline-offset-4'
                  : ''
              }`}
            >
              Orders
            </Link>
            {userRole !== 'buyer' && (
              <Link
                to={dashboardPath}
                className={`whitespace-nowrap shrink-0 hover:text-[#0D0D0D] transition-colors ${
                  location.pathname === dashboardPath
                    ? 'text-[#0D0D0D] underline decoration-[2.5px] decoration-[#C8FF00] underline-offset-4'
                    : ''
                }`}
              >
                {dashboardLabel} Portal
              </Link>
            )}
          </nav>

          {/* Right Controls: Cart always visible; Sign In hidden on mobile to eliminate overflow & duplicate with bottom nav */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={openDrawer}
              className="relative inline-flex items-center gap-2 px-3 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#C8FF00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={`Open cart with ${itemCount} items`}
            >
              <ShoppingBag className="w-4 h-4 stroke-[2.2]" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-extrabold text-[#0D0D0D] bg-[#C8FF00] border border-[#0D0D0D] rounded-md tabular-nums">
                  {itemCount}
                </span>
              )}
            </button>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-sm font-bold text-white bg-[#0D0D0D] border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#262626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-expanded={menuOpen}
                >
                  <UserIcon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline max-w-[100px] truncate">
                    {profile?.name || user.displayName || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#C8FF00]" />
                </button>

                {menuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-2 w-56 z-40 bg-white border-[1.5px] border-[#0D0D0D] shadow-[4px_4px_0px_#0D0D0D] rounded-xl py-1.5 overflow-hidden">
                      <div className="px-4 py-2.5 border-b border-[#0D0D0D]/15 bg-[#F7F5F0]">
                        <p className="text-sm font-bold text-[#0D0D0D] truncate">
                          {profile?.name || user.displayName || 'Member'}
                        </p>
                        <p className="text-xs text-[#525252] truncate">{user.email}</p>
                        <p className="mt-1 inline-block text-[11px] font-bold bg-[#C8FF00] border border-[#0D0D0D] px-2 py-0.5 rounded capitalize">
                          Role: {userRole}
                        </p>
                      </div>
                      <Link
                        to="/orders"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#0D0D0D] hover:bg-[#F7F5F0]"
                      >
                        <Package className="w-4 h-4" />
                        <span>Order History</span>
                      </Link>
                      {(userRole === 'vendor' || userRole === 'admin') && (
                        <Link
                          to="/vendor"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#0D0D0D] hover:bg-[#F7F5F0]"
                        >
                          <Store className="w-4 h-4" />
                          <span>Vendor Dashboard</span>
                        </Link>
                      )}
                      {userRole === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#0D0D0D] hover:bg-[#F7F5F0]"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Admin Dashboard</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 border-t border-[#0D0D0D]/15 mt-1 cursor-pointer"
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
                className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-bold text-white bg-[#0D0D0D] border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#C8FF00] hover:text-[#0D0D0D] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0D0D0D] text-white border-t-[1.5px] border-[#0D0D0D] grid grid-cols-4 h-16"
        aria-label="Mobile navigation"
      >
        <Link
          to="/"
          className={`flex flex-col items-center justify-center text-[11px] font-bold gap-0.5 transition-colors ${
            location.pathname === '/' ? 'text-[#C8FF00]' : 'text-[#A3A3A3]'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </Link>
        <Link
          to="/orders"
          className={`flex flex-col items-center justify-center text-[11px] font-bold gap-0.5 transition-colors ${
            location.pathname === '/orders' ? 'text-[#C8FF00]' : 'text-[#A3A3A3]'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Orders</span>
        </Link>
        <button
          type="button"
          onClick={openDrawer}
          className="relative flex flex-col items-center justify-center text-[11px] font-bold gap-0.5 text-[#A3A3A3] hover:text-white cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Cart{itemCount > 0 ? ` (${itemCount})` : ''}</span>
        </button>
        <Link
          to={user ? dashboardPath : '/auth'}
          className={`flex flex-col items-center justify-center text-[11px] font-bold gap-0.5 transition-colors ${
            location.pathname === '/vendor' ||
            location.pathname === '/admin' ||
            location.pathname === '/auth'
              ? 'text-[#C8FF00]'
              : 'text-[#A3A3A3]'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>{user ? dashboardLabel : 'Sign In'}</span>
        </Link>
      </nav>
    </>
  );
}
