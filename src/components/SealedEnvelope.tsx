import { motion } from 'motion/react';
import { MailOpen } from 'lucide-react';
import { SafeImage } from './SafeImage';
import waxLetterImg from '../assets/images/crimson_wax_letter_k_1797076506650.jpg';

interface SealedEnvelopeProps {
  onOpen: () => void;
  isAccepted: boolean;
}

export function SealedEnvelope({ onOpen, isAccepted }: SealedEnvelopeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[480px]"
    >
      <div className="overflow-hidden rounded-2xl border border-[#26212C] bg-[#141118] shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#100D14]">
          <SafeImage
            src={waxLetterImg}
            alt="A cream love letter sealed with deep crimson wax embossed with the letter K and a pressed rose petal"
            fallbackTitle="For Khushi"
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141118] via-[#141118]/20 to-transparent"
          />
        </div>

        <div className="px-7 pt-4 pb-8 sm:px-9 sm:pb-9 text-center">
          <p className="text-xs tracking-[0.14em] text-[#A49BA7]">
            12 DECEMBER 2026
          </p>

          <h1 className="mt-3 font-serif text-4xl sm:text-[2.65rem] font-medium tracking-tight text-[#F6F1EB]">
            For Khushi
          </h1>

          <p className="mt-2.5 text-sm leading-relaxed text-[#B8AFB9]">
            {isAccepted
              ? 'Sealed on Day One. Forever starts here.'
              : 'A short letter from the day our bond began.'}
          </p>

          <div className="mt-7 flex items-center justify-center">
            <button
              type="button"
              onClick={onOpen}
              className="inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-lg bg-[#A62D3F] px-7 py-3 text-sm font-medium text-[#FAF6EE] hover:bg-[#BA364A] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A6D]"
            >
              <MailOpen className="h-4 w-4" aria-hidden="true" />
              <span>{isAccepted ? 'Read Signed Letter' : 'Open Letter'}</span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
