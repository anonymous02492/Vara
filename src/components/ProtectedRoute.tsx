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
          <div className="h-8 w-56 bg-slate-100 rounded-md animate-pulse" />
          <div className="h-4 w-80 bg-slate-100 rounded-md animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
            <div className="h-28 bg-slate-100 rounded-lg animate-pulse" />
            <div className="h-28 bg-slate-100 rounded-lg animate-pulse" />
            <div className="h-28 bg-slate-100 rounded-lg animate-pulse" />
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
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-slate-100 text-slate-700 mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Your current active role is <strong className="text-slate-900">{userRole}</strong>. This
          area requires{' '}
          <strong className="text-slate-900">{allowedRoles.join(' or ')}</strong> permissions. You
          can switch roles for prototyping in the Dev Tools bar at the bottom right.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
          >
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
