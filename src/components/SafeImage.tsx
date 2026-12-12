import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle = 'Keepsake Visual',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#191520] via-[#121017] to-[#23151B] p-6 text-center ${className}`}
      >
        <Sparkles className="h-6 w-6 text-[#E05A6D]/70 mb-3" aria-hidden="true" />
        <p className="font-serif text-lg text-[#F5F0EB]/90">{fallbackTitle}</p>
        <p className="mt-1 text-xs text-[#A69FA8]">12 Dec 2026</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
