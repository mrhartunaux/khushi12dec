import { motion } from 'motion/react';
import { Flame, Home, Sun, Sparkles, Volleyball } from 'lucide-react';

export type TourDestination = 'park' | 'dinner' | 'volleyball' | 'home';

interface TourSectionProps {
  onSelectDestination: (destination: TourDestination) => void;
}

export function TourSection({ onSelectDestination }: TourSectionProps) {
  return (
    <motion.section
      id="lets-tour-section"
      aria-labelledby="lets-tour-heading"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[880px]"
    >
      <div className="rounded-2xl border border-[#2A2332] bg-[#141118] px-5 py-6 sm:px-8 sm:py-7 shadow-[0_24px_70px_rgba(0,0,0,0.65)] space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.12em] text-[#E05A6D]">
              LET&apos;S TOUR · OUR 3D DATES
            </p>
            <h2
              id="lets-tour-heading"
              className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#F6F1EB]"
            >
              Pick Our Date World Together ✨
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#A49BA7]">
              Step into a 3D space made just for Harshit &amp; Khushi — walk, dine, play volleyball &amp; tour home.
            </p>
          </div>
          <Sparkles className="h-5 w-5 shrink-0 text-[#D4AF37] mt-1" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Option 1: Sunny Park Walk */}
          <button
            type="button"
            onClick={() => onSelectDestination('park')}
            className="group text-left rounded-xl border border-[#332B3D] bg-[#1A1522] p-4 sm:p-5 hover:border-[#D49B4B]/60 hover:bg-[#221A2B] transition-all cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D48C3B]/15 text-[#F2B866]">
                  <Sun className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-medium tracking-wide text-[#D49B4B]">
                  DAYLIGHT 3D
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-medium text-[#FAF6EE]">
                  Sunny Park Walk ☀️
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#B5ACB8]">
                  Stroll hand-in-hand past ducks, flower gazebo &amp; chai stall. Hug, kiss, piggyback, selfie &amp; swing together.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center justify-between rounded-lg bg-[#D48C3B] px-3.5 py-2 text-xs font-medium text-[#1A120B] group-hover:bg-[#E29B49] transition-colors">
              <span>Enter Sunny Park</span>
              <span aria-hidden="true">→</span>
            </div>
          </button>

          {/* Option 2: Romantic 3D Candlelight Dinner */}
          <button
            type="button"
            onClick={() => onSelectDestination('dinner')}
            className="group text-left rounded-xl border border-[#422332] bg-[#1A1219] p-4 sm:p-5 hover:border-[#E05A6D]/65 hover:bg-[#231520] transition-all cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#A62D3F]/20 text-[#F28C9B]">
                  <Flame className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-medium tracking-wide text-[#E88A97]">
                  ROOFTOP DATE
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-medium text-[#FAF6EE]">
                  Candlelight Dinner 🕯️
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#B5ACB8]">
                  Starlit rooftop table for two with glowing candles &amp; roses — clink glasses, feed bites, hold hands &amp; slow dance.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center justify-between rounded-lg bg-[#A62D3F] px-3.5 py-2 text-xs font-medium text-[#FAF6EE] group-hover:bg-[#B93549] transition-colors">
              <span>Start Candlelight Date</span>
              <span aria-hidden="true">→</span>
            </div>
          </button>

          {/* Option 3: Sunset Beach Volleyball 3D */}
          <button
            type="button"
            onClick={() => onSelectDestination('volleyball')}
            className="group text-left rounded-xl border border-[#253B4B] bg-[#121A22] p-4 sm:p-5 hover:border-[#55AEE6]/65 hover:bg-[#17232E] transition-all cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2E74AE]/25 text-[#7DC7F7]">
                  <Volleyball className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-medium tracking-wide text-[#7DC7F7]">
                  CO-OP · 2v2 · 1v1
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-medium text-[#FAF6EE]">
                  Beach Volleyball 🏐
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#B5ACB8]">
                  Play together in a rally, team up as Allies (2v2 vs Bots), or challenge each other 1v1 on a sunset beach court.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center justify-between rounded-lg bg-[#2E74AE] px-3.5 py-2 text-xs font-medium text-[#FAF6EE] group-hover:bg-[#3A87C7] transition-colors">
              <span>Play Volleyball</span>
              <span aria-hidden="true">→</span>
            </div>
          </button>

          {/* Option 4: Our Villa 3D Home Tour */}
          <button
            type="button"
            onClick={() => onSelectDestination('home')}
            className="group text-left rounded-xl border border-[#3E3224] bg-[#1B1612] p-4 sm:p-5 hover:border-[#F4B45A]/65 hover:bg-[#251E17] transition-all cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C98A3A]/20 text-[#F6C478]">
                  <Home className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-medium tracking-wide text-[#F4B45A]">
                  OUR VILLA · HOME
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-medium text-[#FAF6EE]">
                  Home Tour 🏡
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#B5ACB8]">
                  Explore all 6 ground rooms (including Khushi&apos;s &amp; Harshit&apos;s rooms), central lobby, stairs to 2nd floor &amp; rooftop — solo or together.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center justify-between rounded-lg bg-[#C98A3A] px-3.5 py-2 text-xs font-medium text-[#18120B] group-hover:bg-[#DB9A46] transition-colors">
              <span>Enter Our Villa</span>
              <span aria-hidden="true">→</span>
            </div>
          </button>
        </div>
      </div>
    </motion.section>
  );
}
