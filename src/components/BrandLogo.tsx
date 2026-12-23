import { useState } from 'react';

interface BrandLogoProps {
  variant: 'header' | 'footer';
  /** Wrap logo in a crisp light pill when placed on dark or holiday-tinted surfaces */
  onDarkBg?: boolean;
}

export function BrandLogo({ variant, onDarkBg = false }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const isHeader = variant === 'header';

  if (imgFailed) {
    return (
      <span
        className={`inline-flex items-center font-extrabold whitespace-nowrap shrink-0 ${
          isHeader
            ? 'text-2xl tracking-[-0.04em] text-[#0A0A0A]'
            : 'text-base tracking-tight text-white'
        }`}
      >
        <span>Vara</span>
        <span
          className={`rounded-full inline-block ${
            isHeader
              ? 'bg-[#C8FF00] border-[1.5px] border-[#0A0A0A] w-2.5 h-2.5 ml-1'
              : 'bg-[#C8FF00] w-2 h-2 ml-1.5'
          }`}
          aria-hidden="true"
        />
      </span>
    );
  }

  // Always wrap dark-navy vara-logo.png in a clean light pill inside the dark footer
  // or whenever a holiday theme is active in the header so contrast stays razor-sharp.
  if (!isHeader) {
    return (
      <span className="inline-flex items-center justify-center bg-white/95 px-2.5 py-1.5 rounded-lg shadow-sm shrink-0">
        <img
          src="/vara-logo.png"
          alt="Vara"
          onError={() => setImgFailed(true)}
          className="h-8 w-auto object-contain shrink-0 block select-none"
        />
      </span>
    );
  }

  if (onDarkBg) {
    return (
      <span className="inline-flex items-center justify-center bg-white/95 px-2 py-1 rounded-lg shadow-sm border border-[#0A0A0A]/10 shrink-0">
        <img
          src="/vara-logo.png"
          alt="Vara"
          onError={() => setImgFailed(true)}
          className="h-6 sm:h-7 md:h-8 w-auto object-contain shrink-0 block select-none"
        />
      </span>
    );
  }

  return (
    <img
      src="/vara-logo.png"
      alt="Vara"
      onError={() => setImgFailed(true)}
      className="h-7 sm:h-8 md:h-9 w-auto object-contain shrink-0 block select-none"
    />
  );
}
