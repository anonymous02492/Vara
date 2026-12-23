import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import {
  EFFECTIVE_DATE,
  TERMS_VERSION,
  VARA_TERMS_SECTIONS,
  formatTermsAsPlainText,
} from '../data/varaTerms';
import { BrandLogo } from './BrandLogo';

interface TermsGateProps {
  /** Whether the user has accepted the current TERMS_VERSION */
  accepted: boolean;
  /** Optional mode allowing already-accepted users to re-read the agreement */
  manualOpen?: boolean;
  /** Accepted timestamp (ISO string) shown when re-viewing an already accepted agreement */
  acceptedAt?: string | null;
  onAccept: () => void;
  onCloseManual?: () => void;
}

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function TermsGate({
  accepted,
  manualOpen = false,
  acceptedAt = null,
  onAccept,
  onCloseManual,
}: TermsGateProps) {
  const isVisible = !accepted || manualOpen;
  const isReadOnlyReview = accepted && manualOpen;

  const [viewMode, setViewMode] = useState<'review' | 'declined'>('review');
  const [hasReachedEnd, setHasReachedEnd] = useState(false);
  const [manualAcknowledged, setManualAcknowledged] = useState(false);
  const [checked, setChecked] = useState(false);
  const [copied, setCopied] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const plainText = useMemo(() => formatTermsAsPlainText(), []);
  const canCheckAgreement = hasReachedEnd || manualAcknowledged;

  // Reset gate controls whenever it becomes active again (e.g. version bump or cleared storage)
  useEffect(() => {
    if (!accepted) {
      setViewMode('review');
      setHasReachedEnd(false);
      setManualAcknowledged(false);
      setChecked(false);
    }
  }, [accepted]);

  // Lock page scrolling while modal gate is open
  useEffect(() => {
    if (!isVisible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isVisible]);

  // Check if content already fits inside the scroll container without needing to scroll
  const checkScrollPosition = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const threshold = 40;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - threshold) {
      setHasReachedEnd(true);
    }
  }, []);

  useEffect(() => {
    if (!isVisible || viewMode !== 'review' || isReadOnlyReview) return;
    const raf = window.requestAnimationFrame(checkScrollPosition);
    window.addEventListener('resize', checkScrollPosition);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', checkScrollPosition);
    };
  }, [isVisible, viewMode, isReadOnlyReview, checkScrollPosition]);

  // Keyboard focus trap inside modal + safe Escape handling
  useEffect(() => {
    if (!isVisible) return;

    const dialog = dialogRef.current;
    if (dialog) {
      dialog.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (isReadOnlyReview) {
          onCloseManual?.();
        } else {
          // Never bypass acceptance gate on Escape — move to restricted lock view
          setViewMode('declined');
          setChecked(false);
        }
        return;
      }

      if (event.key !== 'Tab' || !dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, viewMode, isReadOnlyReview, onCloseManual]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy via temporary textarea
      try {
        const ta = document.createElement('textarea');
        ta.value = plainText;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        setCopied(false);
      }
    }
  };

  const handleDownloadTxt = () => {
    try {
      const blob = new Blob([plainText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vara-terms-${TERMS_VERSION}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Ignore download errors in restricted sandboxes
    }
  };

  if (!isVisible) return null;

  // Hard-block lock screen shown after Decline (or Escape before accepting)
  if (!isReadOnlyReview && viewMode === 'declined') {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#0D0D0D]/90 flex items-center justify-center p-4 overflow-y-auto"
        role="presentation"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="vara-terms-lock-title"
          className="w-full max-w-md bg-white border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#C8FF00] rounded-xl p-6 text-center focus:outline-none"
        >
          <div className="mx-auto w-12 h-12 rounded-xl bg-[#0D0D0D] text-[#C8FF00] flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2
            id="vara-terms-lock-title"
            className="text-xl font-extrabold text-[#0D0D0D] tracking-tight"
          >
            Access restricted
          </h2>
          <p className="mt-2 text-sm text-[#525252] leading-relaxed">
            You must review and accept the Vara Terms & Conditions ({TERMS_VERSION}) before
            browsing listings, searching, using cart or checkout, onboarding as a seller,
            messaging, or opening Admin Tools.
          </p>
          <button
            type="button"
            onClick={() => setViewMode('review')}
            className="vara-btn-accent mt-6 w-full min-h-[44px] px-5 py-2.5 text-sm font-extrabold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Review Terms & Conditions</span>
          </button>
          <p className="mt-3 text-xs text-[#737373]">
            Effective {EFFECTIVE_DATE} · Version {TERMS_VERSION}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0D0D0D]/82 flex items-center justify-center p-2.5 sm:p-5 overflow-hidden"
      role="presentation"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vara-terms-title"
        aria-describedby="vara-terms-meta"
        className="w-full max-w-3xl max-h-[92dvh] bg-white border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#0D0D0D] rounded-xl flex flex-col overflow-hidden focus:outline-none"
      >
        {/* Header */}
        <header className="px-4 sm:px-6 py-4 bg-[#F7F5F0] border-b-[1.5px] border-[#0D0D0D] shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <BrandLogo variant="header" />
                <span aria-hidden="true" className="text-[#0D0D0D]/30 font-light">|</span>
                <span className="text-xs font-extrabold text-[#0D0D0D] tracking-wide">
                  Terms & Conditions
                </span>
              </div>
              <h2
                id="vara-terms-title"
                className="mt-2 text-lg sm:text-xl font-extrabold text-[#0D0D0D] tracking-tight"
              >
                {isReadOnlyReview
                  ? 'Vara Terms & Conditions'
                  : 'Review & Accept Terms to Continue'}
              </h2>
              <p
                id="vara-terms-meta"
                className="mt-0.5 text-xs font-medium text-[#525252] tabular-nums"
              >
                Version {TERMS_VERSION} · Effective {EFFECTIVE_DATE} · 9 sections
                {isReadOnlyReview && acceptedAt
                  ? ` · Accepted ${new Date(acceptedAt).toLocaleDateString()}`
                  : ''}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D]/30 rounded-lg hover:border-[#0D0D0D] hover:bg-[#C8FF00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D]/30 rounded-lg hover:border-[#0D0D0D] hover:bg-[#C8FF00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download TXT</span>
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable 9-Section Agreement Body */}
        <div
          ref={scrollContainerRef}
          onScroll={checkScrollPosition}
          className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 space-y-6 bg-white"
        >
          <p className="text-xs sm:text-sm text-[#525252] leading-relaxed pb-4 border-b border-[#0D0D0D]/15">
            Please read all nine sections of this agreement carefully. By accepting, you enter
            into a binding agreement with Vara governing your access to the beta marketplace,
            listings, escrow-protected orders, verification, and dispute resolution.
          </p>

          {VARA_TERMS_SECTIONS.map((section) => (
            <article
              key={section.number}
              className="space-y-2.5 pb-5 border-b border-[#0D0D0D]/10 last:border-b-0 last:pb-2"
            >
              <h3 className="text-sm sm:text-base font-extrabold text-[#0D0D0D]">
                {section.number}. {section.title}
              </h3>
              {section.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-xs sm:text-sm text-[#3F3F46] leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="pl-5 list-disc space-y-1.5 text-xs sm:text-sm text-[#3F3F46] leading-relaxed">
                  {section.bullets.map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}

          <div className="pt-2 pb-1 text-center text-xs font-semibold text-[#737373]">
            — End of Vara Terms & Conditions ({TERMS_VERSION}) —
          </div>
        </div>

        {/* Footer Acceptance / Close Controls */}
        <footer className="px-4 sm:px-6 py-4 bg-[#F7F5F0] border-t-[1.5px] border-[#0D0D0D] shrink-0 space-y-3">
          {isReadOnlyReview ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#525252]">
                You have accepted version <strong>{TERMS_VERSION}</strong>.
              </p>
              <button
                type="button"
                onClick={onCloseManual}
                className="vara-btn-accent min-h-[42px] px-5 py-2 text-sm font-extrabold rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <>
              {/* Scroll progress + accessible fallback toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {canCheckAgreement ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#0D0D0D]">
                    <Check className="w-3.5 h-3.5" />
                    <span>All 9 sections unlocked for acknowledgement</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#525252]">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>Scroll to the bottom to enable the agreement checkbox</span>
                  </span>
                )}

                {!canCheckAgreement && (
                  <button
                    type="button"
                    onClick={() => setManualAcknowledged(true)}
                    className="text-xs font-bold text-[#0D0D0D] underline underline-offset-4 hover:text-[#3F3F46] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    I have read all 9 sections
                  </button>
                )}
              </div>

              {/* Unchecked agreement checkbox */}
              <label
                className={`flex items-start gap-2.5 text-xs sm:text-sm leading-snug select-none ${
                  canCheckAgreement
                    ? 'text-[#0D0D0D] cursor-pointer'
                    : 'text-[#737373] cursor-not-allowed'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!canCheckAgreement}
                  onChange={(e) => setChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0D0D0D] shrink-0 disabled:opacity-50"
                />
                <span className="font-semibold">
                  I have read, understood, and agree to the Vara Terms & Conditions ({TERMS_VERSION}
                  ).
                </span>
              </label>

              {/* Action buttons */}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setChecked(false);
                    setViewMode('declined');
                  }}
                  className="min-h-[42px] px-4 py-2 text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#EAE6DC] transition-colors cursor-pointer"
                >
                  Decline
                </button>
                <button
                  type="button"
                  disabled={!checked}
                  onClick={onAccept}
                  className="vara-btn-accent min-h-[42px] px-5 py-2 text-sm font-extrabold rounded-lg disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none cursor-pointer"
                >
                  Accept & Continue
                </button>
              </div>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
