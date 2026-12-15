import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Trash2 } from 'lucide-react';
import girlMissingImg from '../assets/images/cartoon_girl_missing_1797354880542.jpg';
import boyMissingImg from '../assets/images/cartoon_boy_missing_1797354881421.jpg';
import girlKissLoveImg from '../assets/images/cartoon_girl_kiss_love_1797354880737.jpg';
import boyKissLoveImg from '../assets/images/cartoon_boy_kiss_love_1797354881476.jpg';
import girlHugImg from '../assets/images/cartoon_girl_hug_1797077968067.jpg';
import boyHugImg from '../assets/images/cartoon_boy_hug_1797077967458.jpg';
import coupleHuggingImg from '../assets/images/cartoon_couple_hugging_1797077967499.jpg';
import { useTransparentEdgeCutout } from '../utils/stickerCutout';

export type LoveActionKind = 'miss' | 'love' | 'hug' | 'kiss' | 'drama' | 'come';
export type ActionSenderRole = 'khushi' | 'partner';

export function detectLoveActionKind(text: string): LoveActionKind | null {
  const lower = text.toLowerCase();
  if (lower.includes('missing') || lower.includes('yaad aa') || text.includes('🥺💔')) {
    return 'miss';
  }
  if (lower.includes('jhappi') || lower.includes('hug') || lower.includes('gale lag') || text.includes('🫂')) {
    return 'hug';
  }
  if (lower.includes('flying kiss') || lower.includes('muahhh') || text.includes('😘')) {
    return 'kiss';
  }
  if (
    lower.includes('drama') ||
    lower.includes('rent kab') ||
    lower.includes('illegal') ||
    lower.includes('chup hu') ||
    text.includes('😜')
  ) {
    return 'drama';
  }
  if (
    lower.includes('paas aa') ||
    lower.includes('udke aa') ||
    lower.includes('doori khatam') ||
    lower.includes('saath chal') ||
    text.includes('🏃')
  ) {
    return 'come';
  }
  if (lower.includes('love you') || lower.includes('pyaar hota') || text.includes('❤️')) {
    return 'love';
  }
  return null;
}

interface LoveActionCardProps {
  id: string;
  kind: LoveActionKind;
  senderRole: ActionSenderRole;
  text: string;
  timeLabel: string;
  isLatest?: boolean;
  onDelete: () => void;
}

const FLOATING_BY_KIND: Record<LoveActionKind, string[]> = {
  miss: ['🥺', '💔', '💭', '🥹'],
  love: ['❤️', '✨', '🌹', '💖'],
  hug: ['🫂', '💖', '🥹', '✨'],
  kiss: ['💋', '😘', '💖', '✨'],
  drama: ['😜', '😤', '💭', '❤️'],
  come: ['🏃‍♀️', '💨', '💖', '✨'],
};

const ACTION_SUBTITLES: Record<LoveActionKind, { khushi: string; harshit: string }> = {
  miss: {
    khushi: 'missing Harshit 🥺',
    harshit: 'missing Khushi 🥺',
  },
  love: {
    khushi: 'sending love ❤️',
    harshit: 'sending love ❤️',
  },
  hug: {
    khushi: 'sending a tight hug 🫂',
    harshit: 'sending a tight hug 🫂',
  },
  kiss: {
    khushi: 'blew a flying kiss 😘',
    harshit: 'sent flying kisses 😘',
  },
  drama: {
    khushi: 'cute drama mode 😜',
    harshit: 'teasing mode 😜',
  },
  come: {
    khushi: 'running to Harshit 🏃‍♀️',
    harshit: 'coming to Khushi 🏃‍♂️',
  },
};

export function LoveActionCard({
  id,
  kind,
  senderRole,
  text,
  timeLabel,
  isLatest = false,
  onDelete,
}: LoveActionCardProps) {
  const [replayCount, setReplayCount] = useState(0);
  const [hugPhase, setHugPhase] = useState<'approaching' | 'hugging'>('approaching');

  const cleanGirlMissing = useTransparentEdgeCutout(girlMissingImg, 'dark-bg');
  const cleanBoyMissing = useTransparentEdgeCutout(boyMissingImg, 'dark-bg');
  const cleanGirlKiss = useTransparentEdgeCutout(girlKissLoveImg, 'dark-bg');
  const cleanBoyKiss = useTransparentEdgeCutout(boyKissLoveImg, 'dark-bg');
  const cleanGirlHug = useTransparentEdgeCutout(girlHugImg, 'dark-bg');
  const cleanBoyHug = useTransparentEdgeCutout(boyHugImg, 'light-bg');
  const cleanCoupleHug = useTransparentEdgeCutout(coupleHuggingImg, 'dark-bg');

  useEffect(() => {
    if (kind !== 'hug') return;
    setHugPhase('approaching');
    const timer = window.setTimeout(() => {
      setHugPhase('hugging');
    }, 780);
    return () => window.clearTimeout(timer);
  }, [id, kind, replayCount]);

  const isKhushi = senderRole === 'khushi';
  const actionTag = isKhushi ? ACTION_SUBTITLES[kind].khushi : ACTION_SUBTITLES[kind].harshit;
  const floatingSymbols = FLOATING_BY_KIND[kind];

  function renderSingleCharacter() {
    let imgSrc = cleanGirlMissing;
    let altText = 'Cute cartoon character expression';

    if (kind === 'miss' || kind === 'drama') {
      imgSrc = isKhushi ? cleanGirlMissing : cleanBoyMissing;
      altText = isKhushi
        ? 'Cute cartoon girl missing Harshit with puppy eyes'
        : 'Cute cartoon boy missing Khushi while hugging a pillow';
    } else if (kind === 'love' || kind === 'kiss') {
      imgSrc = isKhushi ? cleanGirlKiss : cleanBoyKiss;
      altText = isKhushi
        ? 'Cute cartoon girl blowing a joyful flying kiss'
        : 'Cute cartoon boy holding a glowing red heart';
    } else if (kind === 'come') {
      imgSrc = isKhushi ? cleanGirlHug : cleanBoyHug;
      altText = isKhushi
        ? 'Cute cartoon girl running excitedly toward Harshit'
        : 'Cute cartoon boy running excitedly toward Khushi';
    }

    if (kind === 'miss') {
      return (
        <motion.img
          key={`miss-${id}-${replayCount}`}
          src={imgSrc}
          alt={altText}
          referrerPolicy="no-referrer"
          initial={{ opacity: 0, scale: 0.88, y: 6 }}
          animate={{
            opacity: 1,
            scale: [0.96, 1, 0.97],
            y: [0, 3, 0],
            rotate: [-2.5, 2.5, -2.5],
          }}
          transition={{
            opacity: { duration: 0.25 },
            scale: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
            y: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
            rotate: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="h-32 w-32 object-contain select-none pointer-events-none drop-shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
        />
      );
    }

    if (kind === 'drama') {
      return (
        <motion.img
          key={`drama-${id}-${replayCount}`}
          src={imgSrc}
          alt={altText}
          referrerPolicy="no-referrer"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{
            opacity: 1,
            scale: [1, 1.05, 0.98, 1.04, 1],
            y: [0, -6, 0, -4, 0],
            rotate: [-6, 6, -5, 5, 0],
          }}
          transition={{
            opacity: { duration: 0.2 },
            scale: { duration: 1.3, repeat: Infinity, ease: 'easeInOut' },
            y: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
            rotate: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="h-32 w-32 object-contain select-none pointer-events-none drop-shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
        />
      );
    }

    if (kind === 'come') {
      return (
        <motion.img
          key={`come-${id}-${replayCount}`}
          src={imgSrc}
          alt={altText}
          referrerPolicy="no-referrer"
          initial={{ opacity: 0, x: isKhushi ? -80 : 80, scale: 0.9 }}
          animate={{
            opacity: 1,
            x: isKhushi ? [-32, 24, -10, 16] : [32, -24, 10, -16],
            y: [0, -9, 0, -7, 0],
          }}
          transition={{
            opacity: { duration: 0.2 },
            x: { duration: 1.8, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' },
            y: { duration: 0.55, repeat: Infinity, ease: 'easeInOut' },
          }}
          className={`h-32 w-32 object-contain select-none pointer-events-none drop-shadow-[0_8px_18px_rgba(0,0,0,0.65)] ${
            isKhushi ? '-scale-x-100' : ''
          }`}
        />
      );
    }

    return (
      <motion.img
        key={`lovekiss-${id}-${replayCount}`}
        src={imgSrc}
        alt={altText}
        referrerPolicy="no-referrer"
        initial={{ opacity: 0, scale: 0.84 }}
        animate={{
          opacity: 1,
          scale: [1, 1.06, 1],
          y: [0, -5, 0],
          rotate: kind === 'kiss' ? [-2, 3, -2] : [-1.5, 1.5, -1.5],
        }}
        transition={{
          opacity: { duration: 0.25 },
          scale: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
          y: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
          rotate: { duration: 2.0, repeat: Infinity, ease: 'easeInOut' },
        }}
        className="h-32 w-32 object-contain select-none pointer-events-none drop-shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25 }}
      className={`relative overflow-hidden rounded-xl border px-4 py-3.5 ${
        isLatest
          ? 'border-[#542D3D] bg-gradient-to-b from-[#19111D] via-[#130E18] to-[#0D0A10]'
          : 'border-[#2D2436] bg-gradient-to-b from-[#130F17] to-[#0D0A10]'
      }`}
    >
      {/* Sender, action subtitle, live time & controls */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#A49BA7]">
          <span
            className={
              isKhushi ? 'font-medium text-[#E88A97]' : 'font-medium text-[#8FAEE8]'
            }
          >
            {isKhushi ? 'Khushi 🌸' : 'Harshit 💙'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[#D4BAC4]">{actionTag}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums text-[#BFB6C2]">{timeLabel}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setReplayCount((c) => c + 1)}
            aria-label="Replay action"
            title="Replay animation"
            className="p-1 text-[#9E94A2] hover:text-[#FAF6EE] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete note"
            className="p-1 text-[#786E7D] hover:text-[#E05A6D] transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Animated Character Stage */}
      <div className="relative mt-2 flex h-34 w-full items-center justify-center overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-28 w-40 rounded-full bg-[#E05A6D]/14 blur-2xl"
        />

        {floatingSymbols.map((sym, idx) => (
          <motion.span
            key={`${id}-${replayCount}-${idx}`}
            aria-hidden="true"
            initial={{ opacity: 0, y: 10, scale: 0.7 }}
            animate={
              kind === 'kiss'
                ? {
                    opacity: [0, 1, 0],
                    x: isKhushi ? [-8, -58] : [8, 58],
                    y: [-4, -30],
                    scale: [0.8, 1.15, 0.9],
                  }
                : {
                    opacity: [0, 1, 0],
                    y: [8, -40],
                    x: [0, idx % 2 === 0 ? -10 : 10],
                    scale: [0.8, 1.12, 0.9],
                  }
            }
            transition={{
              duration: 1.7 + idx * 0.25,
              delay: idx * 0.3,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            style={{
              left: `${18 + idx * 20}%`,
              bottom: '20%',
            }}
            className="pointer-events-none absolute text-base select-none"
          >
            {sym}
          </motion.span>
        ))}

        {kind === 'hug' ? (
          <AnimatePresence mode="wait">
            {hugPhase === 'approaching' ? (
              <motion.div
                key={`hug-run-${id}-${replayCount}`}
                initial={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.14 } }}
                className="relative flex w-full items-center justify-center"
              >
                <motion.img
                  src={cleanGirlHug}
                  alt="Cartoon girl running for a hug"
                  referrerPolicy="no-referrer"
                  initial={{ x: -100, opacity: 0.5 }}
                  animate={{ x: -26, opacity: 1, y: [0, -5, 0] }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  className="h-24 w-24 object-contain -scale-x-100 select-none pointer-events-none"
                />
                <motion.img
                  src={cleanBoyHug}
                  alt="Cartoon boy running for a hug"
                  referrerPolicy="no-referrer"
                  initial={{ x: 100, opacity: 0.5 }}
                  animate={{ x: 26, opacity: 1, y: [0, -5, 0] }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  className="h-24 w-24 object-contain -scale-x-100 select-none pointer-events-none"
                />
              </motion.div>
            ) : (
              <motion.img
                key={`hug-couple-${id}-${replayCount}`}
                src={cleanCoupleHug}
                alt="Cute cartoon couple hugging tightly"
                referrerPolicy="no-referrer"
                initial={{ scale: 0.82, opacity: 0 }}
                animate={{ scale: [0.9, 1.05, 1], opacity: 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="h-32 w-auto object-contain select-none pointer-events-none drop-shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
              />
            )}
          </AnimatePresence>
        ) : (
          renderSingleCharacter()
        )}
      </div>

      {/* Words inside the same animated box — never duplicated below */}
      <div className="mt-1 rounded-lg border border-[#2B202F] bg-[#0B090E]/90 px-3.5 py-2.5 text-center">
        <p className="font-serif text-base italic leading-snug text-[#FAF6EE]">
          &ldquo;{text}&rdquo;
        </p>
      </div>
    </motion.div>
  );
}
