import React, { useEffect, useState } from 'react';
import { Music2 } from 'lucide-react';

interface CoverImageProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  colors?: [string, string];
  className?: string;
}

export const CoverImage: React.FC<CoverImageProps> = ({
  src,
  fallbackSrc,
  alt,
  colors = ['#272b36', '#4b5563'],
  className = '',
}) => {
  const [activeSrc, setActiveSrc] = useState(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setActiveSrc(src);
    setFailed(false);
  }, [src]);

  if (failed || !activeSrc) {
    return (
      <div
        className={`flex items-center justify-center text-white/75 ${className}`}
        style={{
          background: `linear-gradient(145deg, ${colors[0]}, ${colors[1]})`,
        }}
        aria-label={alt}
      >
        <Music2 className="w-1/3 h-1/3 opacity-70" />
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => {
        if (fallbackSrc && activeSrc !== fallbackSrc) {
          setActiveSrc(fallbackSrc);
        } else {
          setFailed(true);
        }
      }}
      className={`object-cover ${className}`}
    />
  );
};
