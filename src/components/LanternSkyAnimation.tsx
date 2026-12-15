import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { playCelebrationChime } from '../utils/soundChime';

interface Lantern {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  hue: 'amber' | 'rose';
  alpha: number;
  special?: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

const POETIC_LINES = [
  '12 December 2026 — The night two screens became one sky ✨',
  'Every lantern carries a wish that our bond never breaks 🏮',
  'Always yours, Khushi — across every mile and tomorrow 💖',
];

export function LanternSkyAnimation() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lanternsRef = useRef<Lantern[]>([]);
  const [lineIndex, setLineIndex] = useState(0);
  const [wishCount, setWishCount] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setLineIndex((i) => (i + 1) % POETIC_LINES.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const stars: Star[] = Array.from({ length: 68 }, (_, i) => ({
      x: ((i * 197) % 997) / 997,
      y: ((i * 313) % 720) / 991,
      r: i % 4 === 0 ? 1.5 : 0.85,
      phase: i * 0.65,
    }));

    // Initial floating lanterns
    lanternsRef.current = Array.from({ length: 14 }, (_, i) => ({
      x: 0.08 + ((i * 0.13) % 0.84),
      y: 0.22 + ((i * 0.19) % 0.85),
      w: 14 + (i % 4) * 4,
      h: 20 + (i % 4) * 5,
      vy: 0.00042 + (i % 3) * 0.00014,
      swayAmp: 0.008 + (i % 3) * 0.004,
      swayFreq: 0.001 + (i % 2) * 0.0005,
      phase: i * 1.1,
      hue: i % 3 === 0 ? 'rose' : 'amber',
      alpha: 0.72 + (i % 3) * 0.1,
    }));

    let rafId = 0;

    const render = (time: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.max(280, Math.floor(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep romantic twilight sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#07060C');
      skyGrad.addColorStop(0.58, '#130F1D');
      skyGrad.addColorStop(1, '#211320');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Twinkling starfield
      for (const s of stars) {
        const twinkle = prefersReducedMotion
          ? 0.55
          : 0.3 + 0.45 * Math.sin(time * 0.0018 + s.phase);
        ctx.fillStyle = `rgba(250, 246, 238, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Two connected soul stars: Khushi & Me
      const kX = width * 0.32;
      const kY = height * 0.25;
      const mX = width * 0.68;
      const mY = height * 0.25;
      const pulse = prefersReducedMotion ? 1 : 0.88 + 0.14 * Math.sin(time * 0.0025);

      // Luminous curved connecting thread
      ctx.save();
      ctx.strokeStyle = 'rgba(224, 90, 109, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(kX, kY);
      ctx.quadraticCurveTo(width * 0.5, height * 0.34, mX, mY);
      ctx.stroke();
      ctx.restore();

      const drawSoulStar = (sx: number, sy: number, label: string, color: string) => {
        const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, 22 * pulse);
        halo.addColorStop(0, color);
        halo.addColorStop(1, 'rgba(224, 90, 109, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sx, sy, 22 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FAF6EE';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = 'italic 600 13px "Cormorant Garamond", serif';
        ctx.fillStyle = 'rgba(250, 246, 238, 0.92)';
        ctx.textAlign = 'center';
        ctx.fillText(label, sx, sy - 12);
      };

      drawSoulStar(kX, kY, 'Khushi', 'rgba(224, 90, 109, 0.55)');
      drawSoulStar(mX, mY, 'Me', 'rgba(247, 200, 130, 0.5)');

      // Drifting glowing paper lanterns
      for (const l of lanternsRef.current) {
        if (!prefersReducedMotion) {
          l.y -= l.vy;
          if (l.y < -0.14) {
            l.y = 1.12;
            l.x = 0.08 + Math.random() * 0.84;
            l.special = false;
          }
        }

        const sway = prefersReducedMotion
          ? 0
          : Math.sin(time * l.swayFreq + l.phase) * l.swayAmp;
        const lx = (l.x + sway) * width;
        const ly = l.y * height;

        // Warm outer halo
        const glowRadius = l.special ? l.w * 2.6 : l.w * 1.9;
        const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, glowRadius);
        if (l.hue === 'rose') {
          glow.addColorStop(0, `rgba(242, 130, 148, ${(l.alpha * 0.52).toFixed(2)})`);
          glow.addColorStop(1, 'rgba(224, 90, 109, 0)');
        } else {
          glow.addColorStop(0, `rgba(255, 198, 118, ${(l.alpha * 0.52).toFixed(2)})`);
          glow.addColorStop(1, 'rgba(245, 158, 66, 0)');
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, ly, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // Paper lantern silhouette
        ctx.save();
        ctx.translate(lx, ly);
        const bodyGrad = ctx.createLinearGradient(0, -l.h / 2, 0, l.h / 2);
        if (l.hue === 'rose') {
          bodyGrad.addColorStop(0, '#E87385');
          bodyGrad.addColorStop(0.65, '#F4A3B0');
          bodyGrad.addColorStop(1, '#FFE6B8');
        } else {
          bodyGrad.addColorStop(0, '#E8964A');
          bodyGrad.addColorStop(0.65, '#F8BE70');
          bodyGrad.addColorStop(1, '#FFF1C9');
        }
        ctx.globalAlpha = l.alpha;
        ctx.fillStyle = bodyGrad;

        const rw = l.w / 2;
        const rh = l.h / 2;
        ctx.beginPath();
        ctx.moveTo(-rw * 0.72, -rh);
        ctx.lineTo(rw * 0.72, -rh);
        ctx.quadraticCurveTo(rw * 1.05, 0, rw * 0.58, rh);
        ctx.lineTo(-rw * 0.58, rh);
        ctx.quadraticCurveTo(-rw * 1.05, 0, -rw * 0.72, -rh);
        ctx.closePath();
        ctx.fill();

        // Warm inner flame dot
        ctx.fillStyle = '#FFF9E8';
        ctx.beginPath();
        ctx.arc(0, rh * 0.55, Math.max(1.8, l.w * 0.14), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  function spawnWishLantern(xRatio?: number, yRatio?: number) {
    lanternsRef.current.push({
      x: xRatio ?? 0.25 + Math.random() * 0.5,
      y: yRatio ?? 0.9,
      w: 22,
      h: 30,
      vy: 0.00068,
      swayAmp: 0.01,
      swayFreq: 0.0014,
      phase: Math.random() * Math.PI * 2,
      hue: Math.random() > 0.45 ? 'rose' : 'amber',
      alpha: 0.96,
      special: true,
    });
    if (lanternsRef.current.length > 28) {
      lanternsRef.current.shift();
    }
    setWishCount((c) => c + 1);
    playCelebrationChime();
  }

  function handleCanvasClick(event: MouseEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const xRatio = Math.min(0.9, Math.max(0.1, (event.clientX - rect.left) / rect.width));
    const yRatio = Math.min(0.92, Math.max(0.35, (event.clientY - rect.top) / rect.height));
    spawnWishLantern(xRatio, yRatio);
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#2C2434] bg-[#0B0A0F]">
      <div className="relative">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          aria-label="Interactive starry night sky with floating wish lanterns for Khushi"
          className="block h-[310px] sm:h-[350px] w-full cursor-pointer"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B0A0F]/95 via-[#0B0A0F]/45 to-transparent px-5 pt-10 pb-4 text-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={lineIndex}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.45 }}
              className="font-serif text-lg sm:text-xl italic text-[#FAF6EE]"
            >
              {POETIC_LINES[lineIndex]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#241F2B] bg-[#120F17] px-5 py-3.5">
        <button
          type="button"
          onClick={() => spawnWishLantern()}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-[#A62D3F] px-4 py-2 text-xs font-medium text-[#FAF6EE] hover:bg-[#BA364A] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Release a Wish Lantern 🏮</span>
        </button>

        <p className="text-xs text-[#A49BA7] tabular-nums">
          {wishCount === 0
            ? 'Tap the sky to send a wish up ✨'
            : `${wishCount} wish ${wishCount === 1 ? 'lantern' : 'lanterns'} floating for us 💖`}
        </p>
      </div>
    </div>
  );
}
