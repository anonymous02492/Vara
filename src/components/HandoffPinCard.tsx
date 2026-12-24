import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, LockKeyhole, QrCode } from 'lucide-react';

interface HandoffPinCardProps {
  orderId: string;
  pin: string | null;
  loading?: boolean;
}

export function HandoffPinCard({ orderId, pin, loading = false }: HandoffPinCardProps) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(true);

  const handleCopy = async () => {
    if (!pin) return;
    try {
      await navigator.clipboard.writeText(pin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be blocked in some iframes
    }
  };

  if (loading) {
    return (
      <div className="p-4 rounded-xl bg-[#0D0D0D] text-[#F7F5F0] border-[1.5px] border-[#0D0D0D]">
        <p className="text-xs font-bold text-[#A3A3A3]">Loading your private handoff PIN...</p>
      </div>
    );
  }

  if (!pin) {
    return (
      <div className="p-4 rounded-xl bg-amber-50 border-[1.5px] border-amber-400 text-amber-950 text-xs font-semibold">
        Handoff PIN unavailable for this order. Contact support if this order was placed recently.
      </div>
    );
  }

  const qrValue = `VARA-HANDOFF:${orderId}:${pin}`;

  return (
    <div className="p-4 rounded-xl bg-[#0D0D0D] text-white border-[1.5px] border-[#0D0D0D] shadow-[3px_3px_0px_#C8FF00]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#C8FF00]">
          <LockKeyhole className="w-3.5 h-3.5 shrink-0" />
          <span>Private Handoff PIN</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowQr((v) => !v)}
            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#F7F5F0] border border-white/25 rounded-md hover:border-[#C8FF00] hover:text-[#C8FF00] cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>{showQr ? 'Hide QR' : 'Show QR'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold bg-[#C8FF00] text-[#0D0D0D] rounded-md hover:bg-[#B9EE00] cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-col sm:flex-row items-center gap-4">
        <div className="flex-1 text-center sm:text-left min-w-0">
          <p
            className="text-3xl sm:text-4xl font-extrabold tracking-[0.28em] text-[#C8FF00] tabular-nums pl-[0.14em]"
            aria-label={`Handoff PIN ${pin.split('').join(' ')}`}
          >
            {pin}
          </p>
          <p className="mt-2 text-xs text-[#D4D4D4] leading-relaxed">
            Share this 6-digit PIN <strong className="text-white">only at pickup/delivery</strong>{' '}
            so the vendor can start your 48-hour inspection window. Funds remain held in escrow.
          </p>
        </div>

        {showQr && (
          <div className="bg-white p-2.5 rounded-lg border-[1.5px] border-[#C8FF00] shrink-0">
            <QRCodeSVG value={qrValue} size={96} level="M" includeMargin={false} />
          </div>
        )}
      </div>
    </div>
  );
}
