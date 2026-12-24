import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Database,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';
import {
  deleteAllSeedProducts,
  seedSampleMarketplace,
  subscribeSeedProductCount,
} from '../services/db';

interface DevToolsBarProps {
  onDataSeeded?: () => void;
}

// Completely hidden unless the signed-in user is a verified admin
export function DevToolsBar({ onDataSeeded }: DevToolsBarProps) {
  const { user, profile, isUserAdmin } = useAuth();
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedCount, setSeedCount] = useState<number>(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingSeeds, setDeletingSeeds] = useState(false);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  // Live Firestore count of seeded products (isSeed === true)
  useEffect(() => {
    if (!isUserAdmin || !user) {
      setSeedCount(0);
      return;
    }
    const unsub = subscribeSeedProductCount(
      (count) => setSeedCount(count),
      (error) => {
        console.error('Seed count listener error:', error);
      }
    );
    return () => unsub();
  }, [isUserAdmin, user]);

  // Default focus on Cancel & Escape/Tab trap for the confirmation modal
  useEffect(() => {
    if (!confirmOpen) return;
    const raf = window.requestAnimationFrame(() => {
      cancelBtnRef.current?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deletingSeeds) {
        e.preventDefault();
        setConfirmOpen(false);
        return;
      }
      if (e.key === 'Tab') {
        const cancelEl = cancelBtnRef.current;
        const confirmEl = confirmBtnRef.current;
        if (!cancelEl || !confirmEl) return;
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === cancelEl || active !== confirmEl) {
            e.preventDefault();
            confirmEl.focus();
          }
        } else if (active === confirmEl || active !== cancelEl) {
          e.preventDefault();
          cancelEl.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
    };
  }, [confirmOpen, deletingSeeds]);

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
        `Seeded ${result.stores} sellers, ${result.products} example listings (tagged SEED), and ${result.orders} sample orders.`,
        'success'
      );
      onDataSeeded?.();
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to seed sample data.'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleConfirmDeleteSeeds = async () => {
    setDeletingSeeds(true);
    try {
      const deleted = await deleteAllSeedProducts();
      setConfirmOpen(false);
      showToast(
        deleted === 0
          ? 'No seeded products found to delete.'
          : `Deleted ${deleted} seeded example ${deleted === 1 ? 'product' : 'products'}. Real vendor listings were kept intact.`,
        'success'
      );
      onDataSeeded?.();
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Failed to delete seed products.'), 'error');
    } finally {
      setDeletingSeeds(false);
    }
  };

  const confirmModal =
    confirmOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/65 flex items-center justify-center p-4"
            onClick={() => {
              if (!deletingSeeds) setConfirmOpen(false);
            }}
            role="presentation"
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="devtools-seed-title"
              aria-describedby="devtools-seed-desc"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white text-[#0D0D0D] border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#0D0D0D] rounded-xl p-5 animate-vara-fade"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="devtools-seed-title"
                    className="text-base font-extrabold text-[#0D0D0D] leading-snug"
                  >
                    Are you sure?
                  </h3>
                  <p id="devtools-seed-desc" className="mt-1 text-xs sm:text-sm text-[#525252]">
                    This will permanently delete all{' '}
                    <strong className="text-[#0D0D0D] tabular-nums">{seedCount}</strong> seeded
                    example products. Real vendor products will not be affected.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  ref={cancelBtnRef}
                  type="button"
                  disabled={deletingSeeds}
                  onClick={() => setConfirmOpen(false)}
                  className="min-h-[44px] px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#F7F5F0] disabled:opacity-50 transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                >
                  Cancel
                </button>
                <button
                  ref={confirmBtnRef}
                  type="button"
                  disabled={deletingSeeds}
                  onClick={() => void handleConfirmDeleteSeeds()}
                  className="min-h-[44px] px-4 py-2 text-sm font-extrabold text-white bg-red-600 border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-red-700 disabled:opacity-60 transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                >
                  {deletingSeeds ? 'Deleting...' : 'Yes, delete seeds'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div className="fixed bottom-20 md:bottom-5 right-4 z-40 max-w-[calc(100vw-2rem)]">
        {!expanded ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={seedCount === 0 || seeding || deletingSeeds}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold text-red-400 bg-[#0A0A0A] border-[1.5px] border-red-500 rounded-lg shadow-[3px_3px_0px_rgba(239,68,68,0.45)] hover:bg-red-600 hover:text-white disabled:opacity-55 disabled:hover:bg-[#0A0A0A] disabled:hover:text-red-400 disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete all seeds ({seedCount})</span>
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
              disabled={seeding || deletingSeeds}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-extrabold text-[#0A0A0A] bg-[#C8FF00] hover:bg-[#B9EE00] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{seeding ? 'Seeding Firestore...' : 'Seed Products'}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={seedCount === 0 || seeding || deletingSeeds}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-extrabold rounded-lg border-[1.5px] border-red-500 text-red-400 bg-transparent hover:bg-red-600 hover:text-white disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-red-400 disabled:cursor-not-allowed transition-colors tabular-nums cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete all seeds ({seedCount})</span>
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

      {confirmModal}
    </>
  );
}
