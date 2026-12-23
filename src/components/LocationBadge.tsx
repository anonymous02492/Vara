import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, MapPin, Navigation, Trash2, X } from 'lucide-react';
import { useLocationContext } from '../context/LocationContext';
import { useToast } from '../context/ToastContext';

interface LocationBadgeProps {
  variant: 'header' | 'footer';
}

const SUGGESTED_EXAMPLES = [
  'University of Lagos',
  'Covenant University',
  'Obafemi Awolowo University',
  'Yaba, Lagos',
];

export function LocationBadge({ variant }: LocationBadgeProps) {
  const { location, loading, error, refreshLocation, setManualLocation, clearLocation } =
    useLocationContext();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(location?.label || '');
    setLocalError(null);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, location?.label]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (cleaned.length < 2) {
      setLocalError('Enter at least 2 characters for your campus or city.');
      return;
    }
    const saved = setManualLocation(cleaned);
    if (saved) {
      showToast(`Location set to ${saved.label}.`, 'success');
      setOpen(false);
    }
  };

  const handleRefresh = async () => {
    setLocalError(null);
    const result = await refreshLocation();
    if (result) {
      showToast(`Location updated to ${result.label}.`, 'success');
      setDraft(result.label);
      setOpen(false);
    }
  };

  const handleClear = () => {
    clearLocation();
    setDraft('');
    setLocalError(null);
    showToast('Saved location cleared.', 'info');
    setOpen(false);
  };

  const displayText = location?.label || 'Set location';
  const isUnset = !location;

  const isHeader = variant === 'header';

  const trigger = isHeader ? (
    <div className="flex items-center gap-2 min-w-0 shrink">
      <span
        className="h-4 w-[1.5px] bg-[#0A0A0A]/25 shrink-0"
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={
          location
            ? `Location: ${location.label}. Click to change.`
            : 'Set your campus or city location'
        }
        title={location?.label || 'Set location'}
        className={`group inline-flex items-center gap-1 min-w-0 px-2 py-1 rounded-md text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
          isUnset
            ? 'text-[#525252] border-[#0A0A0A]/20 bg-white/70 hover:border-[#0A0A0A] hover:text-[#0A0A0A] hover:bg-[#C8FF00]'
            : 'text-[#0A0A0A] border-[#0A0A0A] bg-[#C8FF00]/45 hover:bg-[#C8FF00]'
        }`}
      >
        {loading && isUnset ? (
          <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin text-[#0A0A0A]" />
        ) : (
          <MapPin className="w-3.5 h-3.5 shrink-0 stroke-[2.3] text-[#0A0A0A]" />
        )}
        <span className="truncate max-w-[140px] lg:max-w-[150px] xl:max-w-[190px]">
          {loading && isUnset ? 'Locating...' : displayText}
        </span>
      </button>
    </div>
  ) : (
    <div className="flex items-center gap-2 min-w-0">
      <span className="text-white/25 select-none" aria-hidden="true">
        |
      </span>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={
          location
            ? `Location: ${location.label}. Click to change.`
            : 'Set your campus or city location'
        }
        title={location?.label || 'Set location'}
        className="inline-flex items-center gap-1.5 min-w-0 px-2 py-1 rounded-md text-xs font-bold border border-white/20 bg-white/10 text-[#F7F5F0] hover:border-[#C8FF00] hover:text-[#C8FF00] transition-colors whitespace-nowrap cursor-pointer"
      >
        {loading && isUnset ? (
          <Loader2 className="w-3 h-3 shrink-0 animate-spin text-[#C8FF00]" />
        ) : (
          <MapPin className="w-3 h-3 shrink-0 text-[#C8FF00] stroke-[2.3]" />
        )}
        <span className="truncate max-w-[180px] sm:max-w-[240px]">
          {loading && isUnset ? 'Locating...' : displayText}
        </span>
      </button>
    </div>
  );

  const modal = open
    ? createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0A0A]/65 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="vara-location-dialog-title"
        >
          <div
            className="w-full max-w-md bg-[#F7F5F0] border-[1.5px] border-[#0A0A0A] shadow-[6px_6px_0px_#0A0A0A] rounded-2xl overflow-hidden animate-vara-fade"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-[#0A0A0A] text-[#F7F5F0]">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#C8FF00] text-[#0A0A0A]">
                  <MapPin className="w-4 h-4 stroke-[2.4]" />
                </span>
                <div>
                  <h2
                    id="vara-location-dialog-title"
                    className="text-sm font-extrabold tracking-tight text-white"
                  >
                    Your Location
                  </h2>
                  <p className="text-[11px] text-[#A3A3A3]">
                    Auto-detect your campus or area, or enter it manually
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close location dialog"
                className="p-1.5 rounded-md text-[#D4D4D4] hover:text-[#0A0A0A] hover:bg-[#C8FF00] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Current status card */}
              {location && (
                <div className="flex items-start justify-between gap-3 p-3 bg-white border-[1.5px] border-[#0A0A0A] rounded-xl">
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-[#525252]">
                      {location.source === 'manual'
                        ? 'Custom location'
                        : location.kind === 'campus'
                        ? 'Detected campus'
                        : 'Detected area'}
                    </p>
                    <p className="text-sm font-extrabold text-[#0A0A0A] truncate">
                      {location.label}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50 rounded-md shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              )}

              {/* Manual Override Form */}
              <form onSubmit={handleSave} className="space-y-3">
                <div>
                  <label
                    htmlFor="vara-location-input"
                    className="block text-xs font-extrabold text-[#0A0A0A] mb-1.5"
                  >
                    Campus, school, or city name
                  </label>
                  <input
                    id="vara-location-input"
                    type="text"
                    value={draft}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      if (localError) setLocalError(null);
                    }}
                    placeholder="e.g., University of Lagos or Lekki"
                    maxLength={80}
                    autoFocus
                    className="w-full h-10 px-3 text-sm font-semibold bg-white border-[1.5px] border-[#0A0A0A] rounded-lg text-[#0A0A0A] placeholder:text-[#737373] focus:outline-none focus:shadow-[2px_2px_0px_#0A0A0A]"
                  />
                  {localError && (
                    <p className="mt-1.5 text-xs font-semibold text-rose-700">{localError}</p>
                  )}
                </div>

                {/* Quick Suggestions */}
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_EXAMPLES.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => {
                        setDraft(example);
                        setLocalError(null);
                      }}
                      className="px-2 py-1 text-[11px] font-bold bg-white border border-[#0A0A0A]/25 rounded-md text-[#0A0A0A] hover:border-[#0A0A0A] hover:bg-[#C8FF00] transition-colors cursor-pointer"
                    >
                      {example}
                    </button>
                  ))}
                </div>

                {error && (
                  <p className="text-xs font-medium text-amber-900 bg-[#FFF3CD] border border-[#0A0A0A]/30 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <div className="pt-2 flex flex-col sm:flex-row gap-2">
                  <button
                    type="submit"
                    className="vara-btn-accent flex-1 py-2.5 px-4 text-sm font-extrabold rounded-lg cursor-pointer"
                  >
                    Save Location
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleRefresh()}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-bold text-white bg-[#0A0A0A] border-[1.5px] border-[#0A0A0A] rounded-lg hover:bg-[#262626] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#C8FF00]" />
                    ) : (
                      <Navigation className="w-3.5 h-3.5 text-[#C8FF00]" />
                    )}
                    <span>{loading ? 'Detecting...' : 'Auto-detect'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      {trigger}
      {modal}
    </>
  );
}
