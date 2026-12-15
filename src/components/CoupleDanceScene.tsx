import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Music, Pause, Volume2, VolumeX } from 'lucide-react';
import danceSwayImg from '../assets/images/cartoon_couple_dance_sway_1797352903855.jpg';
import danceTwirlImg from '../assets/images/cartoon_couple_dance_twirl_1797352903019.jpg';

const DANCE_CAPTIONS = [
  'Just you, me & our Parisian midnight waltz ✨',
  'Spinning right into forever with you, Khushi 💃🕺',
  'Every heartbeat keeps our rhythm 💖',
];

const FLOATING_NOTES = [
  { symbol: '🎵', left: '18%', delay: 0, duration: 2.3 },
  { symbol: '💖', left: '30%', delay: 0.55, duration: 2.6 },
  { symbol: '🎶', left: '68%', delay: 0.25, duration: 2.4 },
  { symbol: '✨', left: '80%', delay: 0.9, duration: 2.2 },
  { symbol: '💕', left: '50%', delay: 1.2, duration: 2.5 },
];

function useDarkBgCutout(src: string): string {
  const [processedSrc, setProcessedSrc] = useState<string>(src);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;

    img.onload = () => {
      try {
        const maxSide = 460;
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

        const isDarkBg = (idx: number) => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          return r < 34 && g < 34 && b < 34;
        };

        // Flood-fill only from outer borders so dark hair/eyes inside remain crisp
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const pushIfBg = (x: number, y: number) => {
          const pos = y * w + x;
          if (visited[pos]) return;
          if (isDarkBg(pos * 4)) {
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
        // Keep original asset on error
      }
    };

    return () => {
      cancelled = true;
    };
  }, [src]);

  return processedSrc;
}

interface CoupleDanceSceneProps {
  isMusicPlaying: boolean;
  onToggleMusic: () => void;
  onStartMusic: () => void;
}

export function CoupleDanceScene({
  isMusicPlaying,
  onToggleMusic,
  onStartMusic,
}: CoupleDanceSceneProps) {
  const [isDancing, setIsDancing] = useState(false);
  const [pose, setPose] = useState<'sway' | 'twirl'>('sway');
  const [captionIndex, setCaptionIndex] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const cleanSwaySrc = useDarkBgCutout(danceSwayImg);
  const cleanTwirlSrc = useDarkBgCutout(danceTwirlImg);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Alternate smoothly between sway & twirl poses and romantic captions while dancing
  useEffect(() => {
    if (!isDancing) {
      setPose('sway');
      return;
    }

    const poseTimer = window.setInterval(() => {
      setPose((prev) => (prev === 'sway' ? 'twirl' : 'sway'));
    }, 2400);

    const captionTimer = window.setInterval(() => {
      setCaptionIndex((prev) => (prev + 1) % DANCE_CAPTIONS.length);
    }, 3600);

    return () => {
      window.clearInterval(poseTimer);
      window.clearInterval(captionTimer);
    };
  }, [isDancing]);

  function handleToggleDance() {
    setIsDancing((prev) => {
      const next = !prev;
      if (next) {
        onStartMusic();
      }
      return next;
    });
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#2C2434] bg-[#0B0A0F]">
      {/* Stage Canvas */}
      <div className="relative h-[265px] sm:h-[290px] w-full overflow-hidden bg-gradient-to-b from-[#09080E] via-[#130E1D] to-[#1D1220] px-4 pt-5 pb-4 flex flex-col items-center justify-end">
        {/* Soft Moonlit Spotlight Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-4 mx-auto h-48 w-64 rounded-full bg-[#E05A6D]/12 blur-3xl transition-opacity duration-500"
          style={{ opacity: isDancing ? 1 : 0.45 }}
        />

        {/* Warm Dance Floor Ring */}
        <motion.div
          aria-hidden="true"
          animate={
            isDancing && !prefersReducedMotion
              ? { scale: [1, 1.08, 1], opacity: [0.42, 0.72, 0.42] }
              : { scale: 1, opacity: 0.28 }
          }
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute bottom-11 h-8 w-52 rounded-full bg-gradient-to-r from-[#E05A6D]/25 via-[#F6C882]/35 to-[#E05A6D]/25 blur-md"
        />

        {/* Floating Music Notes & Hearts when dancing */}
        {isDancing &&
          !prefersReducedMotion &&
          FLOATING_NOTES.map((item, idx) => (
            <motion.span
              key={idx}
              aria-hidden="true"
              initial={{ opacity: 0, y: 12, scale: 0.75 }}
              animate={{
                opacity: [0, 0.95, 0],
                y: [-10, -96],
                x: [0, idx % 2 === 0 ? -12 : 12, 0],
                scale: [0.8, 1.1, 0.9],
              }}
              transition={{
                duration: item.duration,
                delay: item.delay,
                repeat: Infinity,
                ease: 'easeOut',
              }}
              style={{ left: item.left }}
              className="pointer-events-none absolute bottom-24 text-lg select-none"
            >
              {item.symbol}
            </motion.span>
          ))}

        {/* Cartoon Couple Animated Dance Poses */}
        <div className="relative z-10 flex h-44 sm:h-48 w-full items-center justify-center">
          <AnimatePresence mode="wait">
            {pose === 'sway' ? (
              <motion.div
                key="dance-sway"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={
                  isDancing && !prefersReducedMotion
                    ? {
                        opacity: 1,
                        x: [-10, 10, -10],
                        y: [0, -7, 0, -7, 0],
                        rotate: [-3.5, 3.5, -3.5],
                        scale: [1, 1.02, 1],
                      }
                    : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
                }
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.25 } }}
                transition={
                  isDancing && !prefersReducedMotion
                    ? {
                        opacity: { duration: 0.25 },
                        x: { duration: 1.9, repeat: Infinity, ease: 'easeInOut' },
                        y: { duration: 0.95, repeat: Infinity, ease: 'easeInOut' },
                        rotate: { duration: 1.9, repeat: Infinity, ease: 'easeInOut' },
                        scale: { duration: 1.9, repeat: Infinity, ease: 'easeInOut' },
                      }
                    : { duration: 0.35 }
                }
                className="flex items-center justify-center"
              >
                <img
                  src={cleanSwaySrc}
                  alt="Cartoon couple holding hands and swaying happily together"
                  referrerPolicy="no-referrer"
                  className="h-40 sm:h-44 w-auto object-contain select-none pointer-events-none drop-shadow-[0_10px_24px_rgba(0,0,0,0.6)]"
                />
              </motion.div>
            ) : (
              <motion.div
                key="dance-twirl"
                initial={{ opacity: 0, scale: 0.92, rotate: -4 }}
                animate={
                  isDancing && !prefersReducedMotion
                    ? {
                        opacity: 1,
                        y: [0, -10, -2, -9, 0],
                        x: [0, 7, 0, -7, 0],
                        rotate: [-2, 4.5, -3, 3.5, -2],
                        scale: [0.98, 1.04, 1, 1.03, 0.98],
                      }
                    : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
                }
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.25 } }}
                transition={
                  isDancing && !prefersReducedMotion
                    ? {
                        opacity: { duration: 0.25 },
                        y: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
                        x: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
                        rotate: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
                        scale: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
                      }
                    : { duration: 0.35 }
                }
                className="flex items-center justify-center"
              >
                <img
                  src={cleanTwirlSrc}
                  alt="Cartoon boy gently twirling cartoon girl in a joyful dance"
                  referrerPolicy="no-referrer"
                  className="h-40 sm:h-44 w-auto object-contain select-none pointer-events-none drop-shadow-[0_10px_24px_rgba(0,0,0,0.6)]"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Poetic Dance Caption */}
        <div className="relative z-10 mt-1 text-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={isDancing ? `dancing-${captionIndex}` : 'idle'}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.35 }}
              className="font-serif text-base sm:text-lg italic text-[#FAF6EE]"
            >
              {isDancing
                ? DANCE_CAPTIONS[captionIndex]
                : 'Ready for our first slow dance under the stars? 💃🕺'}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#241F2B] bg-[#120F17] px-5 py-3.5">
        <button
          type="button"
          onClick={handleToggleDance}
          className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer ${
            isDancing
              ? 'border border-[#3D2E3B] bg-[#1E1622] text-[#F4D9DF] hover:bg-[#291D2E]'
              : 'bg-[#A62D3F] text-[#FAF6EE] hover:bg-[#BA364A]'
          }`}
        >
          {isDancing ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause Dance</span>
            </>
          ) : (
            <>
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Let&apos;s Dance Together 💃🕺</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-2.5">
          <p className="text-xs text-[#A49BA7]">
            {isDancing ? 'Midnight waltz playing ✨' : 'Tap to dance to our waltz 🎶'}
          </p>
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={isMusicPlaying ? 'Pause background waltz' : 'Play background waltz'}
            title={isMusicPlaying ? 'Music on' : 'Music paused'}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-[#2B2433] bg-[#0E0C12] text-[#B8AFB9] hover:text-[#FAF6EE] transition-colors cursor-pointer"
          >
            {isMusicPlaying ? (
              <Volume2 className="h-3.5 w-3.5 text-[#E05A6D]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
