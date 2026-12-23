import { useEffect, useRef, useState } from 'react';
import type { HolidayEffect, HolidayTheme } from '../utils/holidayTheme';

interface HolidayEffectsProps {
  theme: HolidayTheme | null;
  /** 'hero' scopes particles inside the dark hero section behind text; 'page' runs behind the cream canvas */
  scope?: 'page' | 'hero';
}

interface TrailPoint {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  color: string;
  phase: number;
  shape: 'flake' | 'orb' | 'ribbon' | 'spark' | 'crescent' | 'star4' | 'star8' | 'lantern';
  trail: TrailPoint[];
  life?: number;
  maxLife?: number;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.26;
    if (i === 0) ctx.moveTo(Math.cos(angle) * rad, Math.sin(angle) * rad);
    else ctx.lineTo(Math.cos(angle) * rad, Math.sin(angle) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEightPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    const rad = i % 2 === 0 ? r : r * 0.46;
    if (i === 0) ctx.moveTo(Math.cos(angle) * rad, Math.sin(angle) * rad);
    else ctx.lineTo(Math.cos(angle) * rad, Math.sin(angle) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.lineWidth = Math.max(1.05, r * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const cx = Math.cos(a);
    const cy = Math.sin(a);
    ctx.moveTo(0, 0);
    ctx.lineTo(cx * r, cy * r);
    const bx = cx * r * 0.58;
    const by = cy * r * 0.58;
    const b1 = a + 0.55;
    const b2 = a - 0.55;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(b1) * r * 0.34, by + Math.sin(b1) * r * 0.34);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(b2) * r * 0.34, by + Math.sin(b2) * r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

function drawCrescent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.35 * Math.PI, 1.65 * Math.PI, false);
  ctx.arc(r * 0.36, 0, r * 0.78, 1.55 * Math.PI, 0.45 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Light-background friendly tint so white/pale flakes remain softly visible on warm cream #F7F5F0 */
function resolveColor(color: string, scope: 'page' | 'hero', fallback: string): string {
  if (scope === 'hero') return color;
  const upper = color.toUpperCase();
  if (upper === '#FFFFFF' || upper === '#ECFDF5' || upper === '#E2E8F0' || upper === '#E0F2FE') {
    return fallback;
  }
  return color;
}

function createAmbientParticle(
  effect: HolidayEffect,
  colors: string[],
  fallbackColor: string,
  scope: 'page' | 'hero',
  width: number,
  height: number,
  initialScatter: boolean
): Particle {
  const goingUpByDefault =
    effect === 'fireworks' ||
    effect === 'sparks' ||
    effect === 'lanterns' ||
    effect === 'crescent-stars';

  const x = Math.random() * width;
  const y = initialScatter
    ? Math.random() * height
    : goingUpByDefault
    ? height + 18
    : -18;

  const color = resolveColor(pick(colors), scope, fallbackColor);
  // Global opacity strictly between 0.35 and 0.55; speed ~0.6x original; smaller max sizes
  const alpha = 0.35 + Math.random() * 0.2;

  switch (effect) {
    case 'snow':
    case 'snow-silver':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.39,
        vy: 0.45 + Math.random() * 0.69,
        size: 3.4 + Math.random() * 4.1,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.015,
        alpha,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: Math.random() < 0.72 ? 'flake' : 'orb',
        trail: [],
      };
    case 'fireworks':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.66,
        vy: -(0.84 + Math.random() * 1.32),
        size: 2.0 + Math.random() * 2.5,
        rotation: 0,
        vRot: 0,
        alpha,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: Math.random() < 0.55 ? 'star4' : 'orb',
        trail: [],
      };
    case 'sparks':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.84,
        vy: -(1.08 + Math.random() * 1.38),
        size: 2.8 + Math.random() * 3.4,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.048,
        alpha,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: 'spark',
        trail: [],
      };
    case 'ribbons-green-gold':
    case 'confetti-ng':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.8,
        vy: 0.63 + Math.random() * 0.87,
        size: 4.0 + Math.random() * 4.0,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.055,
        alpha,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: 'ribbon',
        trail: [],
      };
    case 'crescent-stars':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.27,
        vy: -(0.33 + Math.random() * 0.51),
        size: 4.2 + Math.random() * 4.8,
        rotation: (Math.random() - 0.5) * 0.5,
        vRot: (Math.random() - 0.5) * 0.01,
        alpha,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: Math.random() < 0.35 ? 'crescent' : 'star4',
        trail: [],
      };
    case 'light-beams':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.21,
        vy: 0.24 + Math.random() * 0.36,
        size: 2.4 + Math.random() * 3.0,
        rotation: 0,
        vRot: 0,
        alpha,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: Math.random() < 0.4 ? 'star4' : 'orb',
        trail: [],
      };
    case 'bloom-sparkles':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.36,
        vy: 0.27 + Math.random() * 0.51,
        size: 3.6 + Math.random() * 4.0,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.024,
        alpha,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: 'star4',
        trail: [],
      };
    case 'lanterns':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.24,
        vy: -(0.36 + Math.random() * 0.48),
        size: 4.8 + Math.random() * 4.6,
        rotation: (Math.random() - 0.5) * 0.2,
        vRot: 0,
        alpha,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: 'lantern',
        trail: [],
      };
    case 'geometric-stars':
    default:
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.33,
        vy: 0.21 + Math.random() * 0.42,
        size: 4.0 + Math.random() * 4.0,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.018,
        alpha,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: 'star8',
        trail: [],
      };
  }
}

export function HolidayEffects({ theme, scope = 'page' }: HolidayEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    setReducedMotion(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!theme || reducedMotion) return;
    if (typeof window === 'undefined') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let isDisposed = false;
    let isPaused = document.hidden;

    const resize = () => {
      if (scope === 'hero' && canvas.parentElement) {
        const rect = canvas.parentElement.getBoundingClientRect();
        width = Math.max(1, Math.round(rect.width));
        height = Math.max(1, Math.round(rect.height));
      } else {
        width = window.innerWidth;
        height = window.innerHeight;
      }
      // Cap DPR at 1.5 for smooth mobile performance
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    let resizeObserver: ResizeObserver | null = null;
    if (scope === 'hero' && canvas.parentElement && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }

    const isMobile = window.innerWidth < 768;
    // ~40–50% of original particle density globally
    const ambientCount =
      scope === 'hero'
        ? theme.effect === 'light-beams'
          ? isMobile
            ? 6
            : 10
          : isMobile
          ? 10
          : 18
        : theme.effect === 'snow' || theme.effect === 'snow-silver'
        ? isMobile
          ? 11
          : 19
        : theme.effect === 'light-beams'
        ? isMobile
          ? 7
          : 12
        : isMobile
        ? 10
        : 16;

    const pageFallbackColor = theme.id === 'boxing' ? '#64748B' : theme.accentColor;

    const ambient: Particle[] = Array.from({ length: ambientCount }, () =>
      createAmbientParticle(
        theme.effect,
        theme.particleColors,
        pageFallbackColor,
        scope,
        width,
        height,
        true
      )
    );

    const glitterBursts: Particle[] = [];
    let lastBurstTime = performance.now() - 1800;

    const spawnGlitterBurst = () => {
      const centers =
        scope === 'hero'
          ? isMobile
            ? [{ x: width * 0.72, y: height * 0.32 }]
            : [
                { x: width * 0.32, y: height * 0.28 },
                { x: width * 0.68, y: height * 0.3 },
              ]
          : isMobile
          ? [{ x: width * 0.5, y: height * 0.52 }]
          : [
              { x: width * 0.14, y: height * 0.36 },
              { x: width * 0.86, y: height * 0.42 },
            ];

      for (const center of centers) {
        const count = isMobile ? 5 : 6;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
          const speed = 0.65 + Math.random() * 1.25;
          glitterBursts.push({
            x: center.x,
            y: center.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 2.5 + Math.random() * 3.0,
            rotation: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.06,
            alpha: 0.42 + Math.random() * 0.12,
            color: resolveColor(pick(theme.particleColors), scope, pageFallbackColor),
            phase: Math.random() * Math.PI * 2,
            shape: Math.random() < 0.7 ? 'star4' : 'orb',
            trail: [],
            life: 0,
            maxLife: 1.15 + Math.random() * 0.25,
          });
        }
      }
    };

    let lastFrame = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;

      ctx.clearRect(0, 0, width, height);

      // Gentle diagonal light beams inside dark hero for Good Friday
      if (scope === 'hero' && theme.effect === 'light-beams') {
        ctx.save();
        const beamPositions = [0.24, 0.56, 0.82];
        for (let i = 0; i < beamPositions.length; i++) {
          const bx = width * beamPositions[i] + Math.sin(now * 0.00045 + i) * 20;
          const grad = ctx.createLinearGradient(bx - 80, 0, bx + 120, height);
          grad.addColorStop(0, 'rgba(233, 213, 255, 0.09)');
          grad.addColorStop(0.55, 'rgba(192, 132, 252, 0.04)');
          grad.addColorStop(1, 'rgba(192, 132, 252, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(bx - 55, 0);
          ctx.lineTo(bx + 55, 0);
          ctx.lineTo(bx + 170, height);
          ctx.lineTo(bx - 10, height);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Soft periodic sparkle burst (every 3.5s)
      if (now - lastBurstTime >= 3500) {
        lastBurstTime = now;
        spawnGlitterBurst();
      }

      const maxTrail =
        theme.effect === 'snow' || theme.effect === 'snow-silver'
          ? 5
          : theme.effect === 'fireworks' || theme.effect === 'sparks'
          ? 7
          : 4;

      for (let i = 0; i < ambient.length; i++) {
        const p = ambient[i];
        p.trail.unshift({ x: p.x, y: p.y });
        if (p.trail.length > maxTrail) p.trail.pop();

        const sway = Math.sin(now * 0.0011 + p.phase) * 0.28;
        p.x += (p.vx + sway) * (dt * 60);
        p.y += p.vy * (dt * 60);
        p.rotation += p.vRot * (dt * 60);

        const goingUp = p.vy < 0;
        if (goingUp && p.y < -28) {
          ambient[i] = createAmbientParticle(
            theme.effect,
            theme.particleColors,
            pageFallbackColor,
            scope,
            width,
            height,
            false
          );
          continue;
        }
        if (!goingUp && p.y > height + 28) {
          ambient[i] = createAmbientParticle(
            theme.effect,
            theme.particleColors,
            pageFallbackColor,
            scope,
            width,
            height,
            false
          );
          continue;
        }
        if (p.x < -28) p.x = width + 22;
        if (p.x > width + 28) p.x = -22;

        // Subtle afterimage trail
        for (let t = p.trail.length - 1; t >= 1; t--) {
          const tp = p.trail[t];
          const ratio = 1 - t / p.trail.length;
          ctx.save();
          ctx.globalAlpha = p.alpha * ratio * 0.25;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, Math.max(0.9, p.size * 0.32 * ratio), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Gentle comet tail on snowflakes and sparks
        if (p.shape === 'flake' || p.shape === 'spark') {
          ctx.save();
          const tailLen = p.shape === 'flake' ? p.size * 2.1 : p.size * 2.8;
          const tailDir = goingUp ? tailLen : -tailLen;
          const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + tailDir);
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = p.alpha * 0.3;
          ctx.strokeStyle = grad;
          ctx.lineWidth = p.shape === 'flake' ? 1.15 : 1.4;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x, p.y + tailDir);
          ctx.stroke();
          ctx.restore();
        }

        // Primary soft particle
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;
        ctx.shadowColor = scope === 'hero' ? p.color : 'rgba(15, 23, 42, 0.14)';
        ctx.shadowBlur = scope === 'hero' ? (p.shape === 'lantern' ? 10 : 6) : 3;

        if (p.shape === 'flake') {
          drawSnowflake(ctx, p.x, p.y, p.size, p.rotation);
        } else if (p.shape === 'ribbon') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const wobble = Math.cos(now * 0.004 + p.phase);
          ctx.fillRect(
            -p.size * 0.6,
            -p.size * 0.25,
            p.size * 1.2,
            p.size * 0.5 * Math.abs(wobble) + 1.5
          );
        } else if (p.shape === 'spark') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.34, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.34, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'crescent') {
          drawCrescent(ctx, p.x, p.y, p.size, p.rotation);
        } else if (p.shape === 'star4') {
          const pulse = 0.82 + 0.25 * Math.sin(now * 0.0045 + p.phase);
          drawFourPointStar(ctx, p.x, p.y, p.size * pulse, p.rotation);
        } else if (p.shape === 'star8') {
          const pulse = 0.85 + 0.2 * Math.sin(now * 0.004 + p.phase);
          drawEightPointStar(ctx, p.x, p.y, p.size * pulse, p.rotation);
        } else if (p.shape === 'lantern') {
          const haloGrad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size * 1.9);
          haloGrad.addColorStop(0, '#FEF3C7');
          haloGrad.addColorStop(0.45, p.color);
          haloGrad.addColorStop(1, 'rgba(252, 211, 77, 0)');
          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF9C3';
          ctx.fillRect(p.x - p.size * 0.34, p.y - p.size * 0.44, p.size * 0.68, p.size * 0.88);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Update & draw subtle sparkle bursts
      for (let i = glitterBursts.length - 1; i >= 0; i--) {
        const g = glitterBursts[i];
        g.life = (g.life ?? 0) + dt;
        const maxLife = g.maxLife ?? 1.2;
        if (g.life >= maxLife) {
          glitterBursts.splice(i, 1);
          continue;
        }
        g.trail.unshift({ x: g.x, y: g.y });
        if (g.trail.length > 4) g.trail.pop();

        g.vx *= 0.965;
        g.vy = g.vy * 0.965 + 0.02;
        g.x += g.vx * (dt * 60);
        g.y += g.vy * (dt * 60);
        g.rotation += g.vRot * (dt * 60);

        const progress = g.life / maxLife;
        const fade =
          (progress < 0.2 ? progress / 0.2 : Math.pow(1 - (progress - 0.2) / 0.8, 1.5)) * g.alpha;

        for (let t = g.trail.length - 1; t >= 1; t--) {
          const tp = g.trail[t];
          ctx.save();
          ctx.globalAlpha = fade * (1 - t / g.trail.length) * 0.32;
          ctx.fillStyle = g.color;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, Math.max(0.8, g.size * 0.25 * (1 - t / g.trail.length)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = g.color;
        ctx.shadowColor = g.color;
        ctx.shadowBlur = scope === 'hero' ? 6 : 3;
        if (g.shape === 'star4') {
          drawFourPointStar(ctx, g.x, g.y, g.size * (0.65 + fade * 0.35), g.rotation);
        } else {
          ctx.beginPath();
          ctx.arc(g.x, g.y, g.size * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (!isDisposed && !isPaused) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (isDisposed || isPaused || rafId !== 0) return;
      lastFrame = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        isPaused = true;
        stopLoop();
      } else {
        isPaused = false;
        lastBurstTime = performance.now() - 1800;
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    if (!isPaused) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      isDisposed = true;
      stopLoop();
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [theme, reducedMotion, scope]);

  if (!theme || reducedMotion) return null;

  if (scope === 'hero') {
    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="vara-holiday-canvas absolute inset-0 w-full h-full pointer-events-none z-0"
      />
    );
  }

  return (
    <>
      <div
        aria-hidden="true"
        style={{ background: theme.backdropTint }}
        className="vara-holiday-backdrop fixed inset-x-0 top-0 h-[180px] opacity-30 pointer-events-none z-0 [mask-image:linear-gradient(to_bottom,black_28%,transparent_100%)]"
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="vara-holiday-canvas fixed inset-0 w-full h-full pointer-events-none z-0"
      />
    </>
  );
}
