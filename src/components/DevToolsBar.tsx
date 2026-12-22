import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Database, ShieldCheck, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import { seedSampleMarketplace } from '../services/db';

interface DevToolsBarProps {
  onDataSeeded?: () => void;
}

// Completely hidden unless the signed-in user is the verified single admin (iadebiyi92@gmail.com)
export function DevToolsBar({ onDataSeeded }: DevToolsBarProps) {
  const { user, profile, isUserAdmin } = useAuth();
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [seeding, setSeeding] = useState(false);

  if (!isUserAdmin || !user) {
    return null;
  }

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const result = await seedSampleMarketplace({
        uid: user.uid,
        name: profile?.name || user.displayName || 'Vara Admin',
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

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 z-40 max-w-[calc(100vw-2rem)]">
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-[#F7F5F0] bg-[#0A0A0A] border-[1.5px] border-[#0A0A0A] rounded-lg shadow-[3px_3px_0px_#C8FF00] hover:bg-[#1F1F1F] transition-colors cursor-pointer"
        >
          <Wrench className="w-3.5 h-3.5 text-[#C8FF00]" />
          <span>Admin Tools</span>
          <ChevronUp className="w-3.5 h-3.5 text-[#A3A3A3]" />
        </button>
      ) : (
        <div className="w-80 bg-[#0A0A0A] text-[#F7F5F0] border-[1.5px] border-[#0A0A0A] shadow-[5px_5px_0px_#C8FF00] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C8FF00]" />
              <span className="text-xs font-bold tracking-wide">Admin Quick Tools</span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-1 text-[#A3A3A3] hover:text-white cursor-pointer"
              aria-label="Collapse Admin Tools"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[11px] text-[#D4D4D4]">
            Signed in as verified admin <strong className="text-[#C8FF00]">{user.email}</strong>.
          </p>

          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-extrabold text-[#0A0A0A] bg-[#C8FF00] hover:bg-[#B9EE00] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{seeding ? 'Seeding Firestore...' : 'Seed Sample Sellers & Listings'}</span>
          </button>

          <Link
            to="/admin"
            onClick={() => setExpanded(false)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-[#F7F5F0] border border-white/25 rounded-lg hover:border-[#C8FF00] hover:text-[#C8FF00] transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Open Admin Dashboard</span>
          </Link>
        </div>
      )}
    </div>
  );
}
