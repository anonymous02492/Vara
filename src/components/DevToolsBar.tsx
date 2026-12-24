import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Database, ShieldCheck, Trash2, Wrench } from 'lucide-react';
import { useAdminSeed } from '../context/AdminSeedContext';
import { useAuth } from '../context/AuthContext';

interface DevToolsBarProps {
  onDataSeeded?: () => void;
}

// Completely hidden unless the signed-in user is a verified admin
export function DevToolsBar({ onDataSeeded }: DevToolsBarProps) {
  const { user, isUserAdmin } = useAuth();
  const {
    taggedSeedTotal,
    totalProductCount,
    totalStoreCount,
    totalCatalogCount,
    seeding,
    deleting,
    seedMarketplace,
    openCleanupModal,
  } = useAdminSeed();
  const [expanded, setExpanded] = useState(false);

  if (!isUserAdmin || !user) {
    return null;
  }

  const handleSeed = async () => {
    await seedMarketplace();
    onDataSeeded?.();
  };

  const canClean = taggedSeedTotal > 0 || totalCatalogCount > 0;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 z-40 max-w-[calc(100vw-2rem)]">
      {!expanded ? (
        <div className="relative z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => openCleanupModal(taggedSeedTotal > 0 ? 'tagged' : 'all')}
            disabled={!canClean || seeding || deleting}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold text-red-400 bg-[#0A0A0A] border-[1.5px] border-red-500 rounded-lg shadow-[3px_3px_0px_rgba(239,68,68,0.45)] hover:bg-red-600 hover:text-white disabled:opacity-50 disabled:hover:bg-[#0A0A0A] disabled:hover:text-red-400 disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {taggedSeedTotal > 0
                ? `Delete all seeds (${taggedSeedTotal})`
                : totalCatalogCount > 0
                  ? `Clear ALL (${totalProductCount}P/${totalStoreCount}S)`
                  : 'Delete all seeds (0)'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-[#F7F5F0] bg-[#0A0A0A] border-[1.5px] border-[#0A0A0A] rounded-lg shadow-[3px_3px_0px_#C8FF00] hover:bg-[#1F1F1F] transition-colors cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5 text-[#C8FF00]" />
            <span>Admin Tools</span>
            <ChevronUp className="w-3.5 h-3.5 text-[#A3A3A3]" />
          </button>
        </div>
      ) : (
        <div className="relative z-10 w-80 bg-[#0A0A0A] text-[#F7F5F0] border-[1.5px] border-[#0A0A0A] shadow-[5px_5px_0px_#C8FF00] rounded-xl p-4 space-y-3">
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

          <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-[11px] text-[#D4D4D4] space-y-0.5 tabular-nums">
            <p>
              Tagged seeds: <strong className="text-amber-300">{taggedSeedTotal}</strong>
            </p>
            <p>
              All live catalog:{' '}
              <strong className="text-white">
                {totalProductCount} products, {totalStoreCount} stores
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleSeed()}
            disabled={seeding || deleting}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-extrabold text-[#0A0A0A] bg-[#C8FF00] hover:bg-[#B9EE00] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{seeding ? 'Seeding Firestore...' : 'Seed Products'}</span>
          </button>

          <button
            type="button"
            onClick={() => openCleanupModal('tagged')}
            disabled={!canClean || seeding || deleting}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-extrabold rounded-lg border-[1.5px] border-red-500 text-red-400 bg-transparent hover:bg-red-600 hover:text-white disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-red-400 disabled:cursor-not-allowed transition-colors tabular-nums cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete all seeds ({taggedSeedTotal})</span>
          </button>

          <button
            type="button"
            onClick={() => openCleanupModal('all')}
            disabled={totalCatalogCount === 0 || seeding || deleting}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg border border-red-400/50 text-red-300 bg-red-950/40 hover:bg-red-600 hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors tabular-nums cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              Clear ALL test data ({totalProductCount}P, {totalStoreCount}S)
            </span>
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
