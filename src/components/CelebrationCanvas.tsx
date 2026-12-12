import { useEffect, useRef } from 'react';

interface CelebrationCanvasProps {
  triggerKey: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  kind: 'petal' | 'spark';
  color: string;
  alpha: number;
  swayOffset: number;
}

const PETAL_COLORS = ['#E05A6D', '#C93B52', '#F29CA8', '#9E2A3B'];
const SPARK_COLORS = ['#F7DEC0', '#FAF6EE', '#F3C08D'];

export function CelebrationCanvas({ triggerKey }: CelebrationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (triggerKey === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const originX = width * 0.5;
    const originY = height * 0.62;

    const particles: Particle[] = [];
    for (let i = 0; i < 90; i++) {
      const isPetal = i % 3 !== 0;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = isPetal ? 3.5 + Math.random() * 6.5 : 4.5 + Math.random() * 8;

      particles.push({
        x: originX + (Math.random() - 0.5) * 140,
        y: originY + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: isPetal ? 6 + Math.random() * 6 : 1.8 + Math.random() * 2.5,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.08,
        kind: isPetal ? 'petal' : 'spark',
        color: isPetal
          ? PETAL_COLORS[i % PETAL_COLORS.length]
          : SPARK_COLORS[i % SPARK_COLORS.length],
        alpha: 0.95,
        swayOffset: Math.random() * Math.PI * 2,
      });
    }

    const startTime = performance.now();
    const duration = 4600;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.vy += p.kind === 'petal' ? 0.065 : 0.11;
        p.vx *= 0.992;
        p.x += p.vx + (p.kind === 'petal' ? Math.sin(elapsed * 0.004 + p.swayOffset) * 0.6 : 0);
        p.y += p.vy;
        p.rotation += p.vRot;

        const fade = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
        ctx.globalAlpha = p.alpha * fade;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.kind === 'petal') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.bezierCurveTo(
            p.size * 0.9,
            -p.size * 0.4,
            p.size * 0.8,
            p.size * 0.7,
            0,
            p.size,
          );
          ctx.bezierCurveTo(
            -p.size * 0.8,
            p.size * 0.7,
            -p.size * 0.9,
            -p.size * 0.4,
            0,
            -p.size,
          );
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      ctx.restore();

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [triggerKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
