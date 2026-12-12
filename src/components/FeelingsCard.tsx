import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SafeImage } from './SafeImage';
import { HugScene } from './HugScene';
import cozyBannerImg from '../assets/images/cozy_feelings_banner_1797077771531.jpg';

type MoodKey = 'ping' | 'waiting' | 'after';

interface FloatingBurst {
  id: number;
  emoji: string;
  xOffset: number;
}

const HUG_COUNT_KEY = 'khushi_virtual_hugs_2026';

const MOOD_SCENES: Record<
  MoodKey,
  {
    tabLabel: string;
    title: string;
    caption: string;
  }
> = {
  ping: {
    tabLabel: 'Your Text 📩',
    title: 'Instant Idiot Smile Activated 😁',
    caption: 'Brain: play it cool. Me: replies in 0.2 seconds smiling at the screen like a fool 💖',
  },
  waiting: {
    tabLabel: 'Waiting 👀',
    title: 'Totally Not Checking Phone 📱',
    caption: 'Me pretending to do serious work while glancing at notifications every 4 seconds 😭✨',
  },
  after: {
    tabLabel: 'After Talking 🌙',
    title: 'Full Heart Mode On 🥺',
    caption: 'Even a 10-minute chat with you fixes my entire mood for the rest of the night 🫶',
  },
};

const BURST_EMOJIS = ['🤗', '💖', '🥹', '✨', '🫶'];

export function FeelingsCard() {
  const [activeMood, setActiveMood] = useState<MoodKey>('ping');
  const [hugTrigger, setHugTrigger] = useState(0);
  const [hugCount, setHugCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(HUG_COUNT_KEY);
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [bursts, setBursts] = useState<FloatingBurst[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(HUG_COUNT_KEY, String(hugCount));
    } catch {
      // Ignore storage errors
    }
  }, [hugCount]);

  function handleSendHug() {
    setHugCount((c) => c + 1);
    setHugTrigger((t) => t + 1);

    const now = Date.now();
    const nextBursts: FloatingBurst[] = Array.from({ length: 5 }, (_, idx) => ({
      id: now + idx,
      emoji: BURST_EMOJIS[idx % BURST_EMOJIS.length],
      xOffset: (idx - 2) * 26 + (Math.random() - 0.5) * 14,
    }));

    setBursts((prev) => [...prev, ...nextBursts]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => !nextBursts.some((nb) => nb.id === b.id)));
    }, 1100);
  }

  const currentScene = MOOD_SCENES[activeMood];

  return (
    <motion.section
      aria-labelledby="feelings-heading"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[480px]"
    >
      <div className="overflow-hidden rounded-2xl border border-[#26212C] bg-[#141118] shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#100D14]">
          <SafeImage
            src={cozyBannerImg}
            alt="Two warm paper lanterns glowing beside cozy ceramic mugs at midnight"
            fallbackTitle="My Feelings For You"
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141118] via-[#141118]/20 to-transparent"
          />
        </div>

        <div className="px-7 pt-3 pb-8 sm:px-9 sm:pb-9">
          <div className="text-center">
            <p className="text-xs tracking-[0.14em] text-[#A49BA7]">JUST BETWEEN US 🥹✨</p>

            <h2
              id="feelings-heading"
              className="mt-2.5 font-serif text-3xl sm:text-[2.35rem] font-medium tracking-tight text-[#F6F1EB]"
            >
              My Feelings For You
            </h2>
          </div>

          <div className="mt-5 space-y-3 text-sm leading-[1.75] text-[#C8C0CA] text-center">
            <p>
              Honestly, talking to you is my favourite part of the whole day. The second your
              message pops up, my serious face disappears and I’m just smiling at my phone like an
              idiot 📱😁
            </p>
            <p>
              You make ordinary hours feel lighter, funnier, and way too special — even across a
              screen 🫶🌙
            </p>
          </div>

          {/* Interactive Animated GIF-Style Sticker Box */}
          <div className="mt-6 rounded-xl border border-[#26212C] bg-[#0E0C12] p-4">
            <div role="tablist" aria-label="Cute reaction moments" className="grid grid-cols-3 gap-1.5">
              {(Object.keys(MOOD_SCENES) as MoodKey[]).map((key) => {
                const isSelected = activeMood === key;
                return (
                  <button
                    key={key}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    onClick={() => setActiveMood(key)}
                    className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A6D] ${
                      isSelected
                        ? 'bg-[#261A22] text-[#FAF6EE] border border-[#E05A6D]/45'
                        : 'text-[#A49BA7] hover:text-[#F6F1EB]'
                    }`}
                  >
                    {MOOD_SCENES[key].tabLabel}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-col items-center text-center px-2 py-2">
              <div className="relative h-16 w-28 flex items-center justify-center">
                {activeMood === 'ping' && (
                  <div className="relative flex items-center justify-center">
                    <motion.span
                      animate={{ y: [0, -7, 0], rotate: [-4, 4, -4] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                      className="text-4xl select-none"
                      aria-hidden="true"
                    >
                      🥰
                    </motion.span>
                    <motion.span
                      animate={{ y: [2, -10, 2], opacity: [0.5, 1, 0.5], scale: [0.85, 1.15, 0.85] }}
                      transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute -top-1 -right-5 text-lg select-none"
                      aria-hidden="true"
                    >
                      💓
                    </motion.span>
                    <motion.span
                      animate={{ y: [0, -8, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 1.6, delay: 0.3, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute -top-1 -left-5 text-base select-none"
                      aria-hidden="true"
                    >
                      ✨
                    </motion.span>
                  </div>
                )}

                {activeMood === 'waiting' && (
                  <div className="relative flex items-center justify-center">
                    <motion.span
                      animate={{ x: [-5, 5, -5] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="text-4xl select-none"
                      aria-hidden="true"
                    >
                      👀
                    </motion.span>
                    <motion.span
                      animate={{ rotate: [-12, 12, -12] }}
                      transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut' }}
                      className="ml-2 text-3xl select-none"
                      aria-hidden="true"
                    >
                      📱
                    </motion.span>
                  </div>
                )}

                {activeMood === 'after' && (
                  <div className="relative flex items-center justify-center">
                    <motion.span
                      animate={{ scale: [1, 1.1, 1], y: [0, -4, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      className="text-4xl select-none"
                      aria-hidden="true"
                    >
                      🥹
                    </motion.span>
                    <motion.span
                      animate={{ y: [0, -12, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute -top-2 -right-5 text-lg select-none"
                      aria-hidden="true"
                    >
                      🫶
                    </motion.span>
                    <motion.span
                      animate={{ rotate: [0, 12, 0] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute -top-1 -left-6 text-lg select-none"
                      aria-hidden="true"
                    >
                      🌙
                    </motion.span>
                  </div>
                )}
              </div>

              <p className="mt-1 font-serif text-lg font-medium text-[#F6F1EB]">
                {currentScene.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#B8AFB9]">
                {currentScene.caption}
              </p>
            </div>
          </div>

          {/* Animated Cartoon Hug Stage */}
          <HugScene hugTrigger={hugTrigger} />

          {/* Interactive Cute Virtual Hug Button */}
          <div className="mt-6 relative flex flex-col items-center">
            <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2">
              <AnimatePresence>
                {bursts.map((burst) => (
                  <motion.span
                    key={burst.id}
                    initial={{ opacity: 1, y: 0, x: burst.xOffset, scale: 0.7 }}
                    animate={{ opacity: 0, y: -58, x: burst.xOffset * 1.3, scale: 1.25 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.95, ease: 'easeOut' }}
                    className="absolute text-xl select-none"
                    aria-hidden="true"
                  >
                    {burst.emoji}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={handleSendHug}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#382C36] bg-[#1C1620] px-6 py-2.5 text-sm font-medium text-[#FAF6EE] hover:border-[#E05A6D]/60 hover:bg-[#241B27] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A6D]"
            >
              <span>Send a Virtual Hug 🤗</span>
            </button>

            {hugCount > 0 && (
              <p className="mt-2.5 text-xs text-[#A49BA7] tabular-nums">
                {hugCount === 1
                  ? '1 hug delivered straight to my heart 💖'
                  : `${hugCount} hugs delivered straight to my heart 💖`}
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
