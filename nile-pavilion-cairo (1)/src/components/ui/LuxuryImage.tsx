import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface LuxuryImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

export function LuxuryImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
}: LuxuryImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#e8e4dc] via-[#f7f5f0] to-[#dcd5c7] text-[#263d35] p-6 ${className}`}
      >
        <Building2 className="w-8 h-8 opacity-60 mb-2" strokeWidth={1.25} />
        <span className="font-display text-sm tracking-wide text-center opacity-80">
          Nile Pavilion Cairo
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
