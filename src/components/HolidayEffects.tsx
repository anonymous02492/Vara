import { useEffect, useRef } from 'react';
import type { HolidayEffect, HolidayTheme } from '../utils/holidayTheme';

interface HolidayEffectsProps {
  theme: HolidayTheme | null;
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
    const rad = i % 2 === 0 ? r : r * 0.24;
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
    const rad = i % 2 === 0 ? r : r * 0.45;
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
  ctx.lineWidth = Math.max(1.1, r * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const cx = Math.cos(a);
    const cy = Math.sin(a);
    ctx.moveTo(0, 0);
    ctx.lineTo(cx * r, cy * r);
    // Tiny crystalline branches
    const bx = cx * r * 0.6;
    const by = cy * r * 0.6;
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

function createAmbientParticle(
  effect: HolidayEffect,
  colors: string[],
  width: number,
  height: number,
  initialScatter: boolean
): Particle {
  const x = Math.random() * width;
  const y = initialScatter ? Math.random() * height : effect === 'fireworks' || effect === 'sparks' || effect === 'lanterns' || effect === 'crescent-stars' ? height + 24 : -24;
  const color = pick(colors);

  switch (effect) {
    case 'snow':
    case 'snow-silver':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.65,
        vy: 0.75 + Math.random() * 1.15,
        size: 5 + Math.random() * 6.5,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.025,
        alpha: 0.68 + Math.random() * 0.3,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: Math.random() < 0.72 ? 'flake' : 'orb',
        trail: [],
      };
    case 'fireworks':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 1.1,
        vy: -(1.4 + Math.random() * 2.2),
        size: 2.5 + Math.random() * 3.5,
        rotation: 0,
        vRot: 0,
        alpha: 0.75 + Math.random() * 0.25,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: Math.random() < 0.5 ? 'star4' : 'orb',
        trail: [],
      };
    case 'sparks':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -(1.8 + Math.random() * 2.3),
        size: 4 + Math.random() * 5,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.08,
        alpha: 0.72 + Math.random() * 0.25,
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
        vx: (Math.random() - 0.5) * 1.35,
        vy: 1.05 + Math.random() * 1.45,
        size: 6 + Math.random() * 6,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.09,
        alpha: 0.78 + Math.random() * 0.2,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: 'ribbon',
        trail: [],
      };
    case 'crescent-stars':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -(0.55 + Math.random() * 0.85),
        size: 6 + Math.random() * 7,
        rotation: (Math.random() - 0.5) * 0.6,
        vRot: (Math.random() - 0.5) * 0.015,
        alpha: 0.72 + Math.random() * 0.26,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: Math.random() < 0.35 ? 'crescent' : 'star4',
        trail: [],
      };
    case 'light-beams':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.35,
        vy: 0.4 + Math.random() * 0.6,
        size: 3.5 + Math.random() * 4.5,
        rotation: 0,
        vRot: 0,
        alpha: 0.5 + Math.random() * 0.35,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: Math.random() < 0.4 ? 'star4' : 'orb',
        trail: [],
      };
    case 'bloom-sparkles':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.6,
        vy: 0.45 + Math.random() * 0.85,
        size: 5.5 + Math.random() * 6,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.04,
        alpha: 0.7 + Math.random() * 0.28,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: 'star4',
        trail: [],
      };
    case 'lanterns':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -(0.6 + Math.random() * 0.8),
        size: 7 + Math.random() * 7,
        rotation: (Math.random() - 0.5) * 0.25,
        vRot: 0,
        alpha: 0.72 + Math.random() * 0.24,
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
        vx: (Math.random() - 0.5) * 0.55,
        vy: 0.35 + Math.random() * 0.7,
        size: 6 + Math.random() * 6,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.03,
        alpha: 0.72 + Math.random() * 0.26,
        color,
        phase: Math.random() * Math.PI * 2,
        shape: 'star8',
        trail: [],
      };
  }
}

export function HolidayEffects({ theme }: HolidayEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!theme) return;
    if (typeof window === 'undefined') return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const isMobile = width < 768;
    const ambientCount =
      theme.effect === 'snow' || theme.effect === 'snow-silver'
        ? isMobile
          ? 24
          : 42
        : theme.effect === 'light-beams'
        ? isMobile
          ? 16
          : 26
        : isMobile
        ? 22
        : 36;

    const ambient: Particle[] = Array.from({ length: ambientCount }, () =>
      createAmbientParticle(theme.effect, theme.particleColors, width, height, true)
    );

    const glitterBursts: Particle[] = [];
    let lastBurstTime = performance.now() - 2200; // First glitter sweep pops within ~0.8s so users notice immediately!
    let sweepAlpha = 0;

    const spawnGlitterBurst = () => {
      const centers = isMobile
        ? [
            { x: width * 0.25, y: height * 0.16 },
            { x: width * 0.78, y: height * 0.2 },
          ]
        : [
            { x: width * 0.18, y: height * 0.15 },
            { x: width * 0.5, y: height * 0.12 },
            { x: width * 0.84, y: height * 0.18 },
          ];

      for (const center of centers) {
        const count = isMobile ? 10 : 14;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
          const speed = 1.2 + Math.random() * 2.8;
          glitterBursts.push({
            x: center.x,
            y: center.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 3.5 + Math.random() * 5.5,
            rotation: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.12,
            alpha: 1,
            color: pick(theme.particleColors),
            phase: Math.random() * Math.PI * 2,
            shape: Math.random() < 0.7 ? 'star4' : 'orb',
            trail: [],
            life: 0,
            maxLife: 1.15 + Math.random() * 0.25,
          });
        }
      }
      sweepAlpha = 0.22;
    };

    let lastFrame = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;

      ctx.clearRect(0, 0, width, height);

      // Gentle diagonal light beams for Good Friday
      if (theme.effect === 'light-beams') {
        ctx.save();
        const beamPositions = [0.22, 0.52, 0.78];
        for (let i = 0; i < beamPositions.length; i++) {
          const bx = width * beamPositions[i] + Math.sin(now * 0.0005 + i) * 32;
          const grad = ctx.createLinearGradient(bx - 120, 0, bx + 180, height * 0.75);
          grad.addColorStop(0, 'rgba(233, 213, 255, 0.14)');
          grad.addColorStop(0.5, 'rgba(192, 132, 252, 0.06)');
          grad.addColorStop(1, 'rgba(192, 132, 252, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(bx - 80, 0);
          ctx.lineTo(bx + 80, 0);
          ctx.lineTo(bx + 260, height * 0.85);
          ctx.lineTo(bx - 10, height * 0.85);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Synchronized 3-second glitter burst pulse
      if (now - lastBurstTime >= 3000) {
        lastBurstTime = now;
        spawnGlitterBurst();
      }

      if (sweepAlpha > 0.005) {
        const sweepGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.12,
          20,
          width * 0.5,
          height * 0.12,
          Math.max(width, 640) * 0.58
        );
        sweepGrad.addColorStop(0, theme.glowColor.replace(/[\d.]+\)$/, `${sweepAlpha.toFixed(3)})`));
        sweepGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sweepGrad;
        ctx.fillRect(0, 0, width, height * 0.65);
        sweepAlpha *= 0.93;
      }

      // Update & draw ambient particles with crisp fading afterimage trails
      const maxTrail =
        theme.effect === 'snow' || theme.effect === 'snow-silver'
          ? 7
          : theme.effect === 'fireworks' || theme.effect === 'sparks'
          ? 10
          : 6;

      for (let i = 0; i < ambient.length; i++) {
        const p = ambient[i];
        p.trail.unshift({ x: p.x, y: p.y });
        if (p.trail.length > maxTrail) p.trail.pop();

        const sway = Math.sin(now * 0.0014 + p.phase) * 0.45;
        p.x += (p.vx + sway) * (dt * 60);
        p.y += p.vy * (dt * 60);
        p.rotation += p.vRot * (dt * 60);

        const goingUp = p.vy < 0;
        if (goingUp && p.y < -40) {
          ambient[i] = createAmbientParticle(theme.effect, theme.particleColors, width, height, false);
          continue;
        }
        if (!goingUp && p.y > height + 40) {
          ambient[i] = createAmbientParticle(theme.effect, theme.particleColors, width, height, false);
          continue;
        }
        if (p.x < -40) p.x = width + 30;
        if (p.x > width + 40) p.x = -30;

        // Draw multi-frame afterimage trail
        for (let t = p.trail.length - 1; t >= 1; t--) {
          const tp = p.trail[t];
          const ratio = 1 - t / p.trail.length;
          ctx.save();
          ctx.globalAlpha = p.alpha * ratio * 0.34;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, Math.max(1.2, p.size * 0.38 * ratio), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Subtle luminous comet tail for snowflakes & sparks
        if (p.shape === 'flake' || p.shape === 'spark') {
          ctx.save();
          const tailLen = p.shape === 'flake' ? p.size * 3.1 : p.size * 3.8;
          const tailDir = goingUp ? tailLen : -tailLen;
          const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + tailDir);
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = p.alpha * 0.42;
          ctx.strokeStyle = grad;
          ctx.lineWidth = p.shape === 'flake' ? 1.8 : 2.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x, p.y + tailDir);
          ctx.stroke();
          ctx.restore();
        }

        // Draw primary glowing particle
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.shape === 'lantern' ? 18 : 11;

        if (p.shape === 'flake') {
          drawSnowflake(ctx, p.x, p.y, p.size, p.rotation);
        } else if (p.shape === 'ribbon') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const wobble = Math.cos(now * 0.005 + p.phase);
          ctx.fillRect(-p.size * 0.65, -p.size * 0.28, p.size * 1.3, p.size * 0.56 * Math.abs(wobble) + 1.8);
        } else if (p.shape === 'spark') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.35, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.35, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'crescent') {
          drawCrescent(ctx, p.x, p.y, p.size, p.rotation);
        } else if (p.shape === 'star4') {
          const pulse = 0.8 + 0.35 * Math.sin(now * 0.006 + p.phase);
          drawFourPointStar(ctx, p.x, p.y, p.size * pulse, p.rotation);
        } else if (p.shape === 'star8') {
          const pulse = 0.82 + 0.28 * Math.sin(now * 0.005 + p.phase);
          drawEightPointStar(ctx, p.x, p.y, p.size * pulse, p.rotation);
        } else if (p.shape === 'lantern') {
          const haloGrad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size * 2.1);
          haloGrad.addColorStop(0, '#FEF3C7');
          haloGrad.addColorStop(0.45, p.color);
          haloGrad.addColorStop(1, 'rgba(252, 211, 77, 0)');
          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF9C3';
          ctx.fillRect(p.x - p.size * 0.38, p.y - p.size * 0.48, p.size * 0.76, p.size * 0.96);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Update & draw 3-second glitter burst flare particles
      for (let i = glitterBursts.length - 1; i >= 0; i--) {
        const g = glitterBursts[i];
        g.life = (g.life ?? 0) + dt;
        const maxLife = g.maxLife ?? 1.2;
        if (g.life >= maxLife) {
          glitterBursts.splice(i, 1);
          continue;
        }
        g.trail.unshift({ x: g.x, y: g.y });
        if (g.trail.length > 6) g.trail.pop();

        g.vx *= 0.965;
        g.vy = g.vy * 0.965 + 0.03;
        g.x += g.vx * (dt * 60);
        g.y += g.vy * (dt * 60);
        g.rotation += g.vRot * (dt * 60);

        const progress = g.life / maxLife;
        const fade = progress < 0.2 ? progress / 0.2 : Math.pow(1 - (progress - 0.2) / 0.8, 1.5);

        for (let t = g.trail.length - 1; t >= 1; t--) {
          const tp = g.trail[t];
          ctx.save();
          ctx.globalAlpha = fade * (1 - t / g.trail.length) * 0.45;
          ctx.fillStyle = g.color;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, Math.max(1, g.size * 0.26 * (1 - t / g.trail.length)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = g.color;
        ctx.shadowColor = g.color;
        ctx.shadowBlur = 14;
        if (g.shape === 'star4') {
          drawFourPointStar(ctx, g.x, g.y, g.size * (0.65 + fade * 0.55), g.rotation);
        } else {
          ctx.beginPath();
          ctx.arc(g.x, g.y, g.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  if (!theme) return null;

  return (
    <>
      {/* Frosted Atmospheric Vignette Backdrop (keeps center body text razor sharp!) */}
      <div
        aria-hidden="true"
        style={{ background: theme.backdropTint }}
        className={`vara-holiday-backdrop fixed inset-x-0 top-0 pointer-events-none z-30 ${
          theme.frostedBlur
            ? 'h-[340px] backdrop-blur-[2px] [mask-image:linear-gradient(to_bottom,black_38%,transparent_100%)]'
            : 'h-[260px] [mask-image:linear-gradient(to_bottom,black_32%,transparent_100%)]'
        }`}
      />

      {/* Lightweight 60fps Canvas Particle & 3s Glitter Burst Overlay */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="vara-holiday-canvas fixed inset-0 w-full h-full pointer-events-none z-40"
      />
    </>
  );
}
