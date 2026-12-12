import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Cloud, Heart, PenLine, Sparkles, X } from 'lucide-react';
import { SafeImage } from './SafeImage';
import moonlitHorizonImg from '../assets/images/hero_moonlit_horizon_1797075414123.jpg';

interface LetterSheetProps {
  isAccepted: boolean;
  acceptedDate: string | null;
  replyNote: string;
  userEmail: string | null;
  isSyncing: boolean;
  syncError: string | null;
  onConnectSync: () => Promise<boolean>;
  onSignAndCelebrate: () => void;
  onReplayCelebration: () => void;
  onSaveReply: (note: string) => void;
  onFold: () => void;
}

const RELATIONSHIP_START = '2026-12-12T00:00:00';

function getElapsedText(): string {
  const start = new Date(RELATIONSHIP_START).getTime();
  const diff = Math.max(0, Date.now() - start);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(days)}d · ${pad(hours)}h · ${pad(mins)}m · ${pad(secs)}s`;
}

export function LetterSheet({
  isAccepted,
  acceptedDate,
  replyNote,
  userEmail,
  isSyncing,
  syncError,
  onConnectSync,
  onSignAndCelebrate,
  onReplayCelebration,
  onSaveReply,
  onFold,
}: LetterSheetProps) {
  const [elapsed, setElapsed] = useState<string>(() => getElapsedText());
  const [isWritingReply, setIsWritingReply] = useState(false);
  const [draftReply, setDraftReply] = useState(replyNote);

  useEffect(() => {
    setDraftReply(replyNote);
  }, [replyNote]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsed(getElapsedText());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  function handleSubmitReply(event: FormEvent) {
    event.preventDefault();
    onSaveReply(draftReply.trim().slice(0, 140));
    setIsWritingReply(false);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[640px]"
    >
      <article className="rounded-2xl border border-[#E2D8C8] bg-[#FAF6EE] px-7 py-8 sm:px-12 sm:py-12 text-[#1F1A1D] shadow-[0_28px_80px_rgba(0,0,0,0.55)]">
        {/* Letter Header Metadata */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DDD0] pb-4 text-xs text-[#6E6065]">
          <span>12 December 2026 · Day One</span>
          <span className="font-mono tabular-nums">{elapsed}</span>
        </header>

        {/* Salutation & Short Heartfelt Body */}
        <div className="mt-8 space-y-5 text-[16px] sm:text-[17px] leading-[1.82] text-[#2A2226]">
          <p className="font-serif text-2xl sm:text-[1.75rem] italic font-medium text-[#1F1A1D]">
            My dearest Khushi,
          </p>

          <p>
            Today, 12 December 2026, became special the moment you came into my life. Even though
            our story began online across two screens, every smile, every late conversation, and
            everything I feel for you is completely real.
          </p>

          <p>
            Miles can keep our hands apart for now, never our hearts. My only hope is that this
            bond between us never breaks — not in busy days, not in quiet nights, and not across
            any distance.
          </p>

          <p>
            Thank you for choosing me, Khushi. I promise to protect your peace, listen gently, and
            keep choosing you from Day One onward.
          </p>
        </div>

        {/* Sign-off & Animated Wax Seal Stamp */}
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-serif text-xl italic text-[#1F1A1D]">Always yours,</p>
            <p className="mt-0.5 text-xs tracking-wide text-[#6E6065]">
              12 · 12 · 2026 — Unbreakable
            </p>
          </div>

          {isAccepted && (
            <motion.div
              initial={{ scale: 0.7, opacity: 0, rotate: -10 }}
              animate={{ scale: 1, opacity: 1, rotate: -4 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="flex items-center gap-3.5 rounded-xl border border-[#DFC7BF] bg-[#F5EBE4] px-4 py-2.5"
            >
              <svg
                width="38"
                height="38"
                viewBox="0 0 40 40"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <circle cx="20" cy="20" r="18" fill="#9E2A3B" />
                <circle cx="20" cy="20" r="14" stroke="#E8B4BC" strokeWidth="1" strokeOpacity="0.65" />
                <text
                  x="20"
                  y="23"
                  textAnchor="middle"
                  fill="#FAF6EE"
                  fontSize="10.5"
                  fontFamily="Cormorant Garamond, serif"
                  fontStyle="italic"
                  fontWeight="600"
                >
                  K&amp;I
                </text>
              </svg>
              <div>
                <p className="font-serif text-base italic font-semibold text-[#9E2A3B]">
                  Signed by Khushi
                </p>
                <p className="text-[11px] text-[#6E6065] tabular-nums">
                  {acceptedDate ? `Official · ${acceptedDate}` : 'Official · 12 Dec 2026'}
                </p>
              </div>
            </motion.div>
          )}
        </div>

        {/* Celebration Message Banner once Signed */}
        {isAccepted && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="mt-7 rounded-xl border border-[#DFC7BF] bg-[#F5ECE5] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="font-serif text-lg font-medium text-[#7D1D2C]">
                It’s Official — Forever Starts Today
              </p>
              <p className="text-xs text-[#5A4D52]">
                12 December 2026 is sealed for us. May this bond never break.
              </p>
            </div>
            <button
              type="button"
              onClick={onReplayCelebration}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#D4B4AA] bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#7D1D2C] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E2A3B]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Celebrate</span>
            </button>
          </motion.div>
        )}

        {/* Optional P.S. Reply saved by Khushi */}
        {replyNote && !isWritingReply && (
          <div className="mt-7 border-t border-[#E6DDD0] pt-5">
            <p className="text-xs text-[#6E6065]">P.S. From Khushi</p>
            <p className="mt-1.5 font-serif text-lg italic text-[#2A2226]">“{replyNote}”</p>
          </div>
        )}

        {/* Reply Composer (hidden until tapped) */}
        {isWritingReply && (
          <form
            onSubmit={handleSubmitReply}
            className="mt-7 border-t border-[#E6DDD0] pt-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <label htmlFor="khushi-reply" className="text-xs font-medium text-[#5A4D52]">
                Add a short P.S. line on this letter
              </label>
              <button
                type="button"
                onClick={() => setIsWritingReply(false)}
                aria-label="Cancel reply"
                className="p-1 text-[#6E6065] hover:text-[#1F1A1D] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <input
              id="khushi-reply"
              type="text"
              value={draftReply}
              onChange={(e) => setDraftReply(e.target.value)}
              placeholder="Write a short line back..."
              maxLength={140}
              className="w-full min-h-[42px] rounded-lg border border-[#D8CCB9] bg-white px-3.5 py-2 text-sm text-[#1F1A1D] placeholder:text-[#9A8C91] focus:border-[#9E2A3B] focus:outline-none"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={isSyncing}
                className="min-h-[40px] rounded-lg bg-[#9E2A3B] px-4 py-2 text-xs font-medium text-[#FAF6EE] hover:bg-[#B23346] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isSyncing ? 'Saving...' : 'Save on Letter'}
              </button>
              {replyNote && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftReply('');
                    onSaveReply('');
                    setIsWritingReply(false);
                  }}
                  className="min-h-[40px] px-2 text-xs text-[#6E6065] hover:text-[#9E2A3B] transition-colors cursor-pointer"
                >
                  Clear Note
                </button>
              )}
            </div>
          </form>
        )}

        {/* Tucked Keepsake Photograph + Actions */}
        <footer className="mt-8 border-t border-[#E6DDD0] pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-3.5">
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#DDD2C0] bg-[#141118]">
                <SafeImage
                  src={moonlitHorizonImg}
                  alt="Two luminous trails meeting across a moonlit horizon"
                  fallbackTitle="One Sky"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="font-serif text-sm font-medium text-[#1F1A1D]">Two Screens, One Sky</p>
                <p className="text-xs text-[#6E6065]">May this bond never break</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsWritingReply((v) => !v)}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#D8CCB9] px-3.5 py-2 text-xs font-medium text-[#3D3236] hover:border-[#9E2A3B]/50 hover:text-[#1F1A1D] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E2A3B]"
              >
                <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{replyNote ? 'Edit Note' : 'Write Back'}</span>
              </button>

              {!isAccepted && (
                <button
                  type="button"
                  onClick={onSignAndCelebrate}
                  disabled={isSyncing}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-[#9E2A3B] px-5 py-2.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#B23346] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E2A3B]"
                >
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isSyncing ? 'Sealing...' : 'Sign as Khushi & Seal'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE4D7] pt-3.5 text-[11px] text-[#6E6065]">
            {userEmail ? (
              <span className="inline-flex items-center gap-1.5">
                <Cloud className="h-3.5 w-3.5 text-[#9E2A3B]" aria-hidden="true" />
                <span>Cloud synced ({userEmail})</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void onConnectSync()}
                className="inline-flex items-center gap-1.5 text-[#6E6065] hover:text-[#9E2A3B] underline underline-offset-4 transition-colors cursor-pointer"
              >
                <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in with Google to sync across both browsers</span>
              </button>
            )}
            {syncError && <span className="text-[#9E2A3B]">{syncError}</span>}
          </div>
        </footer>
      </article>

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={onFold}
          className="min-h-[40px] px-3 text-xs text-[#9C939E] hover:text-[#F6F1EB] underline underline-offset-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A6D]"
        >
          Fold back into envelope
        </button>
      </div>
    </motion.div>
  );
}
