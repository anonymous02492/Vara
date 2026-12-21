import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, Database, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import { seedSampleMarketplace } from '../services/db';
import type { UserRole } from '../types';

interface DevToolsBarProps {
  onDataSeeded?: () => void;
}

const VENDOR_STORES = [
  { id: 'store-gadgets', name: 'Circuit Lab Hub (Gadgets)' },
  { id: 'store-cosmetics', name: 'Aura Apothecary (Cosmetics)' },
  { id: 'store-services', name: 'Folio & Fix Studio (Services)' },
];

export function DevToolsBar({ onDataSeeded }: DevToolsBarProps) {
  const { user, profile, userRole, storeId, setDevRoleOverride, devRoleOverride } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleSeed = async () => {
    if (!user) {
      showToast('Please sign in first so sample records can be written securely.', 'error');
      navigate('/auth');
      return;
    }

    setSeeding(true);
    try {
      const result = await seedSampleMarketplace({
        uid: user.uid,
        name: profile?.name || user.displayName || 'Campus User',
        email: user.email || '',
      });
      showToast(
        `Seeded ${result.stores} stores, ${result.products} products, and ${result.orders} sample orders.`,
        'success'
      );
      onDataSeeded?.();
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to seed sample data.'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleRoleSwitch = (role: UserRole) => {
    setDevRoleOverride(role, role === 'vendor' ? storeId || 'store-gadgets' : null);
    showToast(`Switched session view to ${role}.`, 'info');
    if (role === 'vendor') navigate('/vendor');
    if (role === 'admin') navigate('/admin');
    if (role === 'buyer') navigate('/');
  };

  return (
    <div className="fixed bottom-16 md:bottom-4 right-4 z-40 max-w-[calc(100vw-2rem)]">
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 border border-slate-700 rounded-lg shadow-md hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Wrench className="w-3.5 h-3.5 text-emerald-400" />
          <span>Dev Tools</span>
          <span className="text-slate-400">·</span>
          <span className="capitalize text-emerald-300">{userRole}</span>
          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
        </button>
      ) : (
        <div className="w-80 sm:w-96 bg-slate-900 text-slate-100 border border-slate-700 rounded-xl shadow-lg p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold tracking-wide">Dev Tools (Development Only)</span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Collapse Dev Tools"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Seed button */}
          <div className="space-y-2">
            <p className="text-[11px] text-slate-400">
              Populate Firestore with 3 campus stores, 12 products, and 3 sample orders.
            </p>
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{seeding ? 'Seeding Firestore...' : 'Seed Sample Stores & Products'}</span>
            </button>
          </div>

          {/* Role switcher */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Quick session role switch</span>
              {devRoleOverride && (
                <button
                  type="button"
                  onClick={() => setDevRoleOverride(null)}
                  className="text-[11px] text-emerald-400 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['buyer', 'vendor', 'admin'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleRoleSwitch(role)}
                  className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                    userRole === role
                      ? 'bg-white text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>

            {userRole === 'vendor' && (
              <div className="pt-1">
                <label className="block text-[11px] text-slate-400 mb-1">Active Vendor Store</label>
                <select
                  value={storeId || 'store-gadgets'}
                  onChange={(e) => setDevRoleOverride('vendor', e.target.value)}
                  className="w-full h-8 px-2 text-xs bg-slate-800 border border-slate-700 rounded-md text-white focus:outline-none focus:border-emerald-400"
                >
                  {VENDOR_STORES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
