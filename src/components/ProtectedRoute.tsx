import { Link, Navigate, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import type { ReactNode } from 'react';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, userRole, loading } = useAuth();
  const location = useLocation();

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

  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center pb-28">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] text-[#0D0D0D] mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#0D0D0D]">Access Restricted</h1>
        <p className="mt-2 text-sm text-[#525252] leading-relaxed">
          Your current active role is <strong className="text-[#0D0D0D]">{userRole}</strong>. This
          area requires{' '}
          <strong className="text-[#0D0D0D]">{allowedRoles.join(' or ')}</strong> permissions. Switch
          roles in the Dev Tools bar at the bottom right to test this view.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="vara-btn-accent px-5 py-2.5 text-sm font-extrabold rounded-lg"
          >
            Explore Marketplace
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
