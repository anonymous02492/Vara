import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-20 right-4 z-[90] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === 'error';
        const isSuccess = toast.variant === 'success';
        const Icon = isError ? AlertCircle : isSuccess ? CheckCircle2 : Info;
        const borderClass = isError
          ? 'border-[#9F1239] bg-[#FFE4E6] text-[#881337]'
          : isSuccess
            ? 'border-[#0D0D0D] bg-[#C8FF00] text-[#0D0D0D]'
            : 'border-[#0D0D0D] bg-white text-[#0D0D0D]';

        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 border-[1.5px] shadow-[3px_3px_0px_#0D0D0D] rounded-lg animate-vara-fade ${borderClass}`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0 stroke-[2.2]" />
            <p className="text-sm font-bold leading-snug flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-0.5 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
