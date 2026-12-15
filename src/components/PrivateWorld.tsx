import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Lock, Music, Send, Trash2, Unlock, VolumeX } from 'lucide-react';
import { LanternSkyAnimation } from './LanternSkyAnimation';
import { CoupleDanceScene } from './CoupleDanceScene';
import { startDanceMelody } from '../utils/soundChime';

export type PartnerRole = 'khushi' | 'partner';

export interface LoveNoteItem {
  id: string;
  authorRole: PartnerRole;
  text: string;
  createdAtLabel: string;
}

interface PrivateWorldProps {
  isUnlocked: boolean;
  activeRole: PartnerRole;
  notes: LoveNoteItem[];
  syncWarning: string | null;
  onUnlockAttempt: (code: string) => Promise<boolean>;
  onLock: () => void;
  onChangeRole: (role: PartnerRole) => void;
  onAddNote: (text: string) => void;
  onDeleteNote: (id: string) => void;
}

export function PrivateWorld({
  isUnlocked,
  activeRole,
  notes,
  syncWarning,
  onUnlockAttempt,
  onLock,
  onChangeRole,
  onAddNote,
  onDeleteNote,
}: PrivateWorldProps) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [wrongCode, setWrongCode] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  useEffect(() => {
    if (!isUnlocked || !isMusicPlaying) return;
    const stopMusic = startDanceMelody();
    return () => {
      stopMusic();
    };
  }, [isUnlocked, isMusicPlaying]);

  async function handleUnlockSubmit(event: FormEvent) {
    event.preventDefault();
    if (!passcodeInput.trim()) return;
    setUnlocking(true);
    setWrongCode(false);
    const ok = await onUnlockAttempt(passcodeInput);
    setUnlocking(false);
    if (!ok) {
      setWrongCode(true);
    } else {
      setPasscodeInput('');
      setIsMusicPlaying(true);
    }
  }

  function handleNoteSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = noteDraft.trim();
    if (!trimmed) return;
    onAddNote(trimmed);
    setNoteDraft('');
  }

  if (!isUnlocked) {
    return (
      <motion.section
        id="private-world"
        aria-labelledby="secret-lock-heading"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[480px]"
      >
        <div className="rounded-2xl border border-[#26212C] bg-[#141118] px-7 py-8 sm:px-9 text-center shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#382C36] bg-[#1C1620] text-[#E05A6D]">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>

          <p className="mt-4 text-xs tracking-[0.14em] text-[#A49BA7]">ONLY FOR US TWO 🤫💖</p>
          <h2
            id="secret-lock-heading"
            className="mt-2 font-serif text-3xl font-medium text-[#F6F1EB]"
          >
            Our Secret Sky
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#B8AFB9]">
            Enter our secret word to unlock a little surprise &amp; our synced notes.
          </p>

          <form onSubmit={(e) => void handleUnlockSubmit(e)} className="mt-6 space-y-3">
            <label htmlFor="secret-code-input" className="sr-only">
              Secret code
            </label>
            <input
              id="secret-code-input"
              type="password"
              value={passcodeInput}
              onChange={(e) => {
                setPasscodeInput(e.target.value);
                if (wrongCode) setWrongCode(false);
              }}
              placeholder="Enter our secret code..."
              autoComplete="off"
              className="w-full min-h-[46px] rounded-lg border border-[#2E2735] bg-[#0B0A0F] px-4 py-2.5 text-center text-sm text-[#F6F1EB] placeholder:text-[#706776] focus:border-[#E05A6D] focus:outline-none"
            />

            {wrongCode && (
              <p className="text-xs text-[#E88A97]">
                Not quite that code — try our special phrase 💕
              </p>
            )}

            <button
              type="submit"
              disabled={unlocking || !passcodeInput.trim()}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#A62D3F] px-6 py-3 text-sm font-medium text-[#FAF6EE] hover:bg-[#BA364A] disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A6D]"
            >
              <Unlock className="h-4 w-4" aria-hidden="true" />
              <span>{unlocking ? 'Unlocking...' : 'Unlock Surprise ✨'}</span>
            </button>
          </form>
        </div>
      </motion.section>
    );
  }

  return (
    <motion.section
      id="private-world"
      aria-labelledby="private-world-heading"
      initial={{ opacity: 0, scale: 0.96, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[640px]"
    >
      <div className="rounded-2xl border border-[#2A2332] bg-[#141118] px-5 py-6 sm:px-8 sm:py-8 shadow-[0_24px_70px_rgba(0,0,0,0.65)] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.12em] text-[#E05A6D]">12 DECEMBER 2026 · JUST US TWO</p>
            <h2
              id="private-world-heading"
              className="mt-1 font-serif text-3xl font-medium text-[#F6F1EB]"
            >
              Under One Sky, Forever
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMusicPlaying((prev) => !prev)}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isMusicPlaying
                  ? 'border-[#542836] bg-[#1E141C] text-[#F4D9DF] hover:bg-[#291A26]'
                  : 'border-[#2F2837] bg-[#0E0C12] text-[#A49BA7] hover:text-[#F6F1EB]'
              }`}
            >
              {isMusicPlaying ? (
                <>
                  <Music className="h-3.5 w-3.5 text-[#E05A6D]" aria-hidden="true" />
                  <span>Music On</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Play Music</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsMusicPlaying(false);
                onLock();
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#2F2837] bg-[#0E0C12] px-3 py-1.5 text-xs text-[#A49BA7] hover:text-[#F6F1EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lock</span>
            </button>
          </div>
        </div>

        {/* Magical Animated Floating Lanterns & Connected Soul Stars */}
        <LanternSkyAnimation />

        {/* Cute Animated Couple Dance Section */}
        <CoupleDanceScene
          isMusicPlaying={isMusicPlaying}
          onToggleMusic={() => setIsMusicPlaying((prev) => !prev)}
          onStartMusic={() => setIsMusicPlaying(true)}
        />

        {syncWarning && (
          <div className="rounded-xl border border-[#5A2D38] bg-[#24141A] px-4 py-3 text-xs text-[#F4CDD4]">
            {syncWarning}
          </div>
        )}

        {/* Simple, Zero-Clutter Private Replies */}
        <div className="border-t border-[#241F2B] pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-serif text-xl text-[#F6F1EB]">Leave a Little Note 💌</p>
            <div className="inline-flex rounded-lg border border-[#292330] bg-[#0E0C12] p-1 gap-1">
              <button
                type="button"
                onClick={() => onChangeRole('khushi')}
                className={`min-h-[32px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeRole === 'khushi'
                    ? 'bg-[#A62D3F] text-[#FAF6EE]'
                    : 'text-[#A49BA7] hover:text-[#F6F1EB]'
                }`}
              >
                Khushi 🌸
              </button>
              <button
                type="button"
                onClick={() => onChangeRole('partner')}
                className={`min-h-[32px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeRole === 'partner'
                    ? 'bg-[#364463] text-[#FAF6EE]'
                    : 'text-[#A49BA7] hover:text-[#F6F1EB]'
                }`}
              >
                Me 💙
              </button>
            </div>
          </div>

          <form onSubmit={handleNoteSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="mini-note-input" className="sr-only">
              Write a sweet note
            </label>
            <input
              id="mini-note-input"
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={`Write something sweet as ${activeRole === 'khushi' ? 'Khushi 🌸' : 'Me 💙'}...`}
              maxLength={240}
              className="flex-1 min-h-[44px] rounded-lg border border-[#2B2433] bg-[#0B0A0F] px-3.5 py-2.5 text-sm text-[#F6F1EB] placeholder:text-[#706776] focus:border-[#E05A6D] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!noteDraft.trim()}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#A62D3F] px-5 py-2.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#BA364A] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>

          {notes.length > 0 && (
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-[#24202B] bg-[#0E0C12] px-4 py-3 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-[#9C939E]">
                      <span
                        className={
                          note.authorRole === 'khushi' ? 'text-[#E88A97]' : 'text-[#8FAEE8]'
                        }
                      >
                        {note.authorRole === 'khushi' ? 'Khushi 🌸' : 'Me 💙'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{note.createdAtLabel}</span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[#F6F1EB]">{note.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    aria-label="Delete note"
                    className="p-1.5 text-[#786E7D] hover:text-[#E05A6D] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
