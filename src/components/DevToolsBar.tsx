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
  { id: 'store-cosmetics', name: 'Aura Apothecary (Skincare)' },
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
        name: profile?.name || user.displayName || 'Vara Member',
        email: user.email || '',
      });
      showToast(
        `Seeded ${result.stores} sellers, ${result.products} listings, and ${result.orders} sample orders.`,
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
    <div className="fixed bottom-20 md:bottom-5 right-4 z-40 max-w-[calc(100vw-2rem)]">
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-white bg-[#0D0D0D] border-[1.5px] border-[#0D0D0D] rounded-lg shadow-[3px_3px_0px_#C8FF00] hover:bg-[#1F1F1F] transition-colors cursor-pointer"
        >
          <Wrench className="w-3.5 h-3.5 text-[#C8FF00]" />
          <span>Dev Tools</span>
          <span className="text-[#737373]">·</span>
          <span className="capitalize text-[#C8FF00]">{userRole}</span>
          <ChevronUp className="w-3.5 h-3.5 text-[#A3A3A3]" />
        </button>
      ) : (
        <div className="w-80 sm:w-96 bg-[#0D0D0D] text-white border-[1.5px] border-[#0D0D0D] shadow-[5px_5px_0px_#C8FF00] rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#C8FF00]" />
              <span className="text-xs font-bold tracking-wide">Dev Tools (Prototype Only)</span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-1 text-[#A3A3A3] hover:text-white cursor-pointer"
              aria-label="Collapse Dev Tools"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Seed button */}
          <div className="space-y-2">
            <p className="text-[11px] text-[#D4D4D4]">
              Populate Firestore with 3 verified sellers, 12 products & services, and 3 sample orders.
            </p>
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-extrabold text-[#0D0D0D] bg-[#C8FF00] hover:bg-[#B9EE00] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{seeding ? 'Seeding Firestore...' : 'Seed Sample Sellers & Listings'}</span>
            </button>
          </div>

          {/* Role switcher */}
          <div className="space-y-2 pt-2 border-t border-white/15">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#D4D4D4]">Quick session role switch</span>
              {devRoleOverride && (
                <button
                  type="button"
                  onClick={() => setDevRoleOverride(null)}
                  className="text-[11px] font-bold text-[#C8FF00] hover:underline cursor-pointer"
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
                  className={`py-1.5 text-xs font-bold rounded-md capitalize transition-colors cursor-pointer ${
                    userRole === role
                      ? 'bg-[#C8FF00] text-[#0D0D0D]'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>

            {userRole === 'vendor' && (
              <div className="pt-1">
                <label className="block text-[11px] text-[#D4D4D4] mb-1">Active Seller Account</label>
                <select
                  value={storeId || 'store-gadgets'}
                  onChange={(e) => setDevRoleOverride('vendor', e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-semibold bg-white/10 border border-white/25 rounded-md text-white focus:outline-none focus:border-[#C8FF00]"
                >
                  {VENDOR_STORES.map((s) => (
                    <option key={s.id} value={s.id} className="text-[#0D0D0D]">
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
