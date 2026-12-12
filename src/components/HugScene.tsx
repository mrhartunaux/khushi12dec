import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import boyImg from '../assets/images/cartoon_boy_hug_1797077967458.jpg';
import girlImg from '../assets/images/cartoon_girl_hug_1797077968067.jpg';
import coupleImg from '../assets/images/cartoon_couple_hugging_1797077967499.jpg';

interface HugSceneProps {
  hugTrigger: number;
}

function useTransparentEdgeCutout(src: string, mode: 'light-bg' | 'dark-bg'): string {
  const [processedSrc, setProcessedSrc] = useState<string>(src);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;

    img.onload = () => {
      try {
        const maxSide = 420;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const isBgPixel = (idx: number) => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          if (mode === 'light-bg') {
            return r > 234 && g > 234 && b > 234;
          }
          return r < 34 && g < 34 && b < 34;
        };

        // Flood-fill from all 4 edges so interior colors (e.g., cream sweater) remain untouched
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const pushIfBg = (x: number, y: number) => {
          const pos = y * w + x;
          if (visited[pos]) return;
          if (isBgPixel(pos * 4)) {
            visited[pos] = 1;
            queue[tail++] = pos;
          }
        };

        for (let x = 0; x < w; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfBg(0, y);
          pushIfBg(w - 1, y);
        }

        while (head < tail) {
          const pos = queue[head++];
          const px = pos % w;
          const py = (pos - px) / w;

          data[pos * 4 + 3] = 0;

          if (px > 0) pushIfBg(px - 1, py);
          if (px < w - 1) pushIfBg(px + 1, py);
          if (py > 0) pushIfBg(px, py - 1);
          if (py < h - 1) pushIfBg(px, py + 1);
        }

        ctx.putImageData(imgData, 0, 0);
        const resultUrl = canvas.toDataURL('image/png');
        if (!cancelled) {
          setProcessedSrc(resultUrl);
        }
      } catch {
        // Keep original src on error
      }
    };

    return () => {
      cancelled = true;
    };
  }, [src, mode]);

  return processedSrc;
}

export function HugScene({ hugTrigger }: HugSceneProps) {
  const [phase, setPhase] = useState<'approaching' | 'hugging'>('approaching');

  const cleanBoySrc = useTransparentEdgeCutout(boyImg, 'light-bg');
  const cleanGirlSrc = useTransparentEdgeCutout(girlImg, 'dark-bg');
  const cleanCoupleSrc = useTransparentEdgeCutout(coupleImg, 'dark-bg');

  useEffect(() => {
    if (hugTrigger === 0) return;
    setPhase('approaching');
    const timer = window.setTimeout(() => {
      setPhase('hugging');
    }, 850);
    return () => window.clearTimeout(timer);
  }, [hugTrigger]);

  if (hugTrigger === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      className="mt-5 overflow-hidden rounded-xl border border-[#2D232E] bg-[#0E0C12] px-4 py-5"
    >
      <div className="relative h-44 w-full flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          {phase === 'approaching' ? (
            <motion.div
              key={`approach-${hugTrigger}`}
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              className="relative w-full h-full flex items-center justify-center"
            >
              {/* Girl slides in from the left, mirrored to face right */}
              <motion.img
                src={cleanGirlSrc}
                alt="Cartoon girl running from the left for a hug"
                referrerPolicy="no-referrer"
                initial={{ x: -135, opacity: 0.4, scale: 0.92 }}
                animate={{ x: -34, opacity: 1, scale: 1, y: [0, -6, 0, -4, 0] }}
                transition={{
                  duration: 0.82,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="h-32 w-32 object-contain -scale-x-100 select-none pointer-events-none"
              />

              {/* Boy slides in from the right, mirrored to face left */}
              <motion.img
                src={cleanBoySrc}
                alt="Cartoon boy running from the right for a hug"
                referrerPolicy="no-referrer"
                initial={{ x: 135, opacity: 0.4, scale: 0.92 }}
                animate={{ x: 34, opacity: 1, scale: 1, y: [0, -6, 0, -4, 0] }}
                transition={{
                  duration: 0.82,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="h-32 w-32 object-contain -scale-x-100 select-none pointer-events-none"
              />
            </motion.div>
          ) : (
            <motion.div
              key={`hug-${hugTrigger}`}
              initial={{ scale: 0.86, opacity: 0 }}
              animate={{ scale: [0.86, 1.05, 1], opacity: 1 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex items-center justify-center"
            >
              <img
                src={cleanCoupleSrc}
                alt="Cartoon girl and boy hugging happily with floating hearts"
                referrerPolicy="no-referrer"
                className="h-40 w-auto object-contain select-none pointer-events-none"
              />

              {/* Floating hearts & sparkles around the hug */}
              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: [0, 1, 0], y: -28 }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                className="absolute -top-1 left-4 text-lg select-none"
                aria-hidden="true"
              >
                💖
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: [0, 1, 0], y: -32 }}
                transition={{ duration: 1.5, delay: 0.35, repeat: Infinity, ease: 'easeOut' }}
                className="absolute -top-2 right-4 text-lg select-none"
                aria-hidden="true"
              >
                🥹
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="mt-1 text-center font-serif text-base italic text-[#F4D9DF]">
        {phase === 'approaching'
          ? 'Running straight into your arms... 🏃‍♀️🏃‍♂️'
          : 'Tightest hug delivered! Never letting go 🫂💖'}
      </p>
    </motion.div>
  );
}
