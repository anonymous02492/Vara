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
import { BrandLogo } from './BrandLogo';
import { LocationBadge } from './LocationBadge';
import { NotificationBell } from './NotificationBell';
import type { HolidayTheme } from '../utils/holidayTheme';

interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  holidayTheme?: HolidayTheme | null;
}

export function Navbar({ searchQuery = '', onSearchChange, holidayTheme = null }: NavbarProps) {
  const { user, profile, userRole, isUserAdmin, isEmailVerified, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const dashboardPath = isUserAdmin ? '/admin' : userRole === 'vendor' ? '/vendor' : '/orders';
  const dashboardLabel = isUserAdmin ? 'Admin' : userRole === 'vendor' ? 'Vendor' : 'Orders';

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
      <header
        style={
          holidayTheme
            ? {
                borderBottomColor: 'color-mix(in srgb, var(--holiday-primary) 42%, #0A0A0A)',
              }
            : undefined
        }
        className="sticky top-0 z-40 w-full bg-[#F7F5F0]/95 backdrop-blur border-b-[1.5px] border-[#0A0A0A]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6 min-w-0">
          {/* Brand Logo + Subtle Festive Pill + Location Badge */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink">
            <Link
              to="/"
              aria-label="Vara home"
              className="whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <BrandLogo variant="header" onDarkBg={Boolean(holidayTheme)} />
              {holidayTheme && (
                <span
                  title={holidayTheme.name}
                  aria-label={holidayTheme.name}
                  style={{
                    borderColor: 'color-mix(in srgb, var(--holiday-primary) 55%, #0A0A0A)',
                  }}
                  className="hidden min-[420px]:inline-flex items-center gap-1 px-1.5 xl:px-2 py-0.5 rounded-full bg-[#0A0A0A] text-[#F7F5F0] border text-[10px] font-bold leading-none shrink-0"
                >
                  <span aria-hidden="true" className="text-[11px]">{holidayTheme.badgeEmoji}</span>
                  <span className="hidden xl:inline tracking-tight">{holidayTheme.shortLabel}</span>
                </span>
              )}
            </Link>
            <LocationBadge variant="header" />
          </div>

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
                className="w-full h-10 pl-9 pr-3 text-sm font-medium bg-white border-[1.5px] border-[#0A0A0A] rounded-lg text-[#0A0A0A] placeholder:text-[#737373] focus:outline-none focus:shadow-[2px_2px_0px_#0A0A0A] transition-shadow"
              />
            </div>
          )}

          {/* Desktop Navigation Links — Admin link hidden from everyone except verified iadebiyi92@gmail.com */}
          <nav className="hidden md:flex items-center gap-4 xl:gap-6 text-sm font-bold text-[#3F3F46] shrink-0">
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 hover:text-[#0A0A0A] transition-colors ${
                isHome ? 'text-[#0A0A0A] underline decoration-[2.5px] decoration-[#C8FF00] underline-offset-4' : ''
              }`}
            >
              Marketplace
            </Link>
            <Link
              to="/orders"
              className={`whitespace-nowrap shrink-0 hover:text-[#0A0A0A] transition-colors ${
                location.pathname === '/orders'
                  ? 'text-[#0A0A0A] underline decoration-[2.5px] decoration-[#C8FF00] underline-offset-4'
                  : ''
              }`}
            >
              Orders
            </Link>
            {userRole === 'vendor' && isEmailVerified && (
              <Link
                to="/vendor"
                className={`whitespace-nowrap shrink-0 hover:text-[#0A0A0A] transition-colors ${
                  location.pathname === '/vendor'
                    ? 'text-[#0A0A0A] underline decoration-[2.5px] decoration-[#C8FF00] underline-offset-4'
                    : ''
                }`}
              >
                Vendor Portal
              </Link>
            )}
            {isUserAdmin && (
              <Link
                to="/admin"
                className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border-[1.5px] border-[#0A0A0A] transition-colors ${
                  location.pathname === '/admin'
                    ? 'bg-[#C8FF00] text-[#0A0A0A]'
                    : 'bg-[#0A0A0A] text-[#F7F5F0] hover:bg-[#C8FF00] hover:text-[#0A0A0A]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <NotificationBell />

            <button
              type="button"
              onClick={openDrawer}
              className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-2 px-2.5 sm:px-3 py-2 text-sm font-bold text-[#0A0A0A] bg-white border-[1.5px] border-[#0A0A0A] rounded-lg hover:bg-[#C8FF00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={`Open cart with ${itemCount} items`}
            >
              <ShoppingBag className="w-4 h-4 stroke-[2.2]" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-extrabold text-[#0A0A0A] bg-[#C8FF00] border border-[#0A0A0A] rounded-md tabular-nums">
                  {itemCount}
                </span>
              )}
            </button>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-sm font-bold text-white bg-[#0A0A0A] border-[1.5px] border-[#0A0A0A] rounded-lg hover:bg-[#262626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-expanded={menuOpen}
                >
                  <UserIcon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {profile?.username ? `@${profile.username}` : profile?.name || 'Account'}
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
                    <div className="absolute right-0 mt-2 w-60 z-40 bg-white border-[1.5px] border-[#0A0A0A] shadow-[4px_4px_0px_#0A0A0A] rounded-xl py-1.5 overflow-hidden">
                      <div className="px-4 py-2.5 border-b border-[#0A0A0A]/15 bg-[#F7F5F0]">
                        <p className="text-sm font-extrabold text-[#0A0A0A] truncate">
                          {profile?.username ? `@${profile.username}` : profile?.name || 'Member'}
                        </p>
                        <p className="text-xs text-[#525252] truncate">{user.email}</p>
                        <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold bg-[#0A0A0A] text-[#F7F5F0] px-2 py-0.5 rounded capitalize">
                            {userRole}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                              isEmailVerified
                                ? 'bg-[#C8FF00] text-[#0A0A0A] border-[#0A0A0A]'
                                : 'bg-[#FFF3CD] text-[#0A0A0A] border-[#0A0A0A]'
                            }`}
                          >
                            {isEmailVerified ? 'Verified' : 'Unverified'}
                          </span>
                        </div>
                      </div>
                      <Link
                        to="/orders"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#0A0A0A] hover:bg-[#F7F5F0]"
                      >
                        <Package className="w-4 h-4" />
                        <span>Order History</span>
                      </Link>
                      {(userRole === 'vendor' || isUserAdmin) && (
                        <Link
                          to="/vendor"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#0A0A0A] hover:bg-[#F7F5F0]"
                        >
                          <Store className="w-4 h-4" />
                          <span>Vendor Dashboard</span>
                        </Link>
                      )}
                      {isUserAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm font-bold text-[#0A0A0A] hover:bg-[#C8FF00]"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Admin Dashboard</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 border-t border-[#0A0A0A]/15 mt-1 cursor-pointer"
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
                className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-bold text-white bg-[#0A0A0A] border-[1.5px] border-[#0A0A0A] rounded-lg hover:bg-[#C8FF00] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0A0A0A] text-white border-t-[1.5px] border-[#0A0A0A] grid grid-cols-4 h-16"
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
