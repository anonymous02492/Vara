import type { HolidayTheme } from '../utils/holidayTheme';

interface HolidayEffectLayerProps {
  theme: HolidayTheme | null;
}

// Fixed lightweight positions so falling snow stays deterministic, tiny, and zero-JS-overhead
const SNOW_FLAKES = [
  { left: '4%', size: 4, duration: '11s', delay: '-2s', opacity: 0.55 },
  { left: '11%', size: 3, duration: '14s', delay: '-7s', opacity: 0.45 },
  { left: '19%', size: 5, duration: '12.5s', delay: '-4s', opacity: 0.4 },
  { left: '27%', size: 3, duration: '15s', delay: '-9s', opacity: 0.5 },
  { left: '35%', size: 4, duration: '13s', delay: '-1s', opacity: 0.42 },
  { left: '44%', size: 3, duration: '16s', delay: '-11s', opacity: 0.5 },
  { left: '52%', size: 5, duration: '12s', delay: '-6s', opacity: 0.35 },
  { left: '61%', size: 3, duration: '14.5s', delay: '-3s', opacity: 0.5 },
  { left: '69%', size: 4, duration: '11.5s', delay: '-8s', opacity: 0.45 },
  { left: '77%', size: 3, duration: '15.5s', delay: '-5s', opacity: 0.5 },
  { left: '84%', size: 5, duration: '13.5s', delay: '-10s', opacity: 0.38 },
  { left: '91%', size: 3, duration: '12.2s', delay: '-4.5s', opacity: 0.48 },
  { left: '96%', size: 4, duration: '14.2s', delay: '-7.5s', opacity: 0.42 },
  { left: '15%', size: 3, duration: '17s', delay: '-12s', opacity: 0.35 },
  { left: '58%', size: 4, duration: '13.8s', delay: '-2.5s', opacity: 0.4 },
  { left: '73%', size: 3, duration: '16.5s', delay: '-13s', opacity: 0.42 },
];

export function HolidayEffectLayer({ theme }: HolidayEffectLayerProps) {
  if (!theme || theme.effect !== 'snow') return null;

  return (
    <div
      className="vara-snow-layer fixed inset-0 z-30 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {SNOW_FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="vara-snowflake"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        />
      ))}
    </div>
  );
}
