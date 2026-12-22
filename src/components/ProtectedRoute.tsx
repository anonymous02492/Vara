import { useEffect, type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { UserRole } from '../types';
import { VerifyEmailScreen } from './VerifyEmailScreen';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  requireAdmin?: boolean;
  requireVerified?: boolean;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requireAdmin = false,
  requireVerified = true,
}: ProtectedRouteProps) {
  const { user, userRole, isUserAdmin, isEmailVerified, loading } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  const unauthorizedAdmin = !loading && requireAdmin && (!user || !isUserAdmin);

  useEffect(() => {
    if (unauthorizedAdmin) {
      showToast('Unauthorized access', 'error');
    }
  }, [unauthorizedAdmin, showToast]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="space-y-4">
          <div className="h-8 w-56 bg-[#EAE6DC] rounded-md animate-pulse" />
          <div className="h-4 w-80 bg-[#EAE6DC] rounded-md animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
            <div className="h-28 bg-[#EAE6DC] rounded-xl animate-pulse" />
            <div className="h-28 bg-[#EAE6DC] rounded-xl animate-pulse" />
            <div className="h-28 bg-[#EAE6DC] rounded-xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  // Strict single-admin lockdown: redirect everyone else immediately to /
  if (requireAdmin && (!user || !isUserAdmin)) {
    return <Navigate to="/" replace />;
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (requireVerified && !isEmailVerified) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F7F5F0] pb-24">
        <VerifyEmailScreen />
      </main>
    );
  }

  if (allowedRoles && !allowedRoles.includes(userRole) && !(isUserAdmin && allowedRoles.includes('admin'))) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center pb-28">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#0A0A0A] text-[#C8FF00] mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#0A0A0A]">Access Restricted</h1>
        <p className="mt-2 text-sm text-[#525252] leading-relaxed">
          Your account role is <strong className="text-[#0A0A0A]">{userRole}</strong>. This area
          requires <strong className="text-[#0A0A0A]">{allowedRoles.join(' or ')}</strong>{' '}
          permissions.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link to="/" className="vara-btn-accent px-5 py-2.5 text-sm font-extrabold rounded-lg">
            Explore Marketplace
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
