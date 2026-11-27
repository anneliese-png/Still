import React, { useCallback, useRef } from 'react';

interface ArcScrubberProps {
  position: number;
  duration: number;
  onSeek: (seconds: number) => void;
  className?: string;
}

export const ArcScrubber: React.FC<ArcScrubberProps> = ({
  position,
  duration,
  onSeek,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);

  const cx = 140;
  const cy = -4;
  const r = 128;
  const startAngleDeg = 156;
  const endAngleDeg = 24;
  const sweepDeg = startAngleDeg - endAngleDeg;

  const progress = duration > 0 ? Math.max(0, Math.min(1, position / duration)) : 0;
  const currentAngleDeg = startAngleDeg - progress * sweepDeg;

  const polarToCartesian = (angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const pStart = polarToCartesian(startAngleDeg);
  const pEnd = polarToCartesian(endAngleDeg);
  const pCur = polarToCartesian(currentAngleDeg);

  const trackPath = `M ${pStart.x.toFixed(2)} ${pStart.y.toFixed(2)} A ${r} ${r} 0 0 0 ${pEnd.x.toFixed(2)} ${pEnd.y.toFixed(2)}`;
  const activePath =
    progress > 0.002
      ? `M ${pStart.x.toFixed(2)} ${pStart.y.toFixed(2)} A ${r} ${r} 0 0 0 ${pCur.x.toFixed(2)} ${pCur.y.toFixed(2)}`
      : '';

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg || duration <= 0) return;
      const rect = svg.getBoundingClientRect();
      const scaleX = 280 / rect.width;
      const scaleY = 136 / rect.height;
      const x = (clientX - rect.left) * scaleX;
      const y = (clientY - rect.top) * scaleY;

      let deg = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
      if (deg < 0) deg += 360;

      const clampedDeg = Math.max(endAngleDeg, Math.min(startAngleDeg, deg));
      const ratio = (startAngleDeg - clampedDeg) / sweepDeg;
      onSeek(ratio * duration);
    },
    [duration, onSeek, sweepDeg]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onSeek(Math.min(duration, position + 5));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onSeek(Math.max(0, position - 5));
    }
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 280 136"
      role="slider"
      tabIndex={0}
      aria-label="Seek track position"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(position)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={`w-full max-w-[286px] touch-none select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 rounded-xl ${className}`}
    >
      <defs>
        <linearGradient id="still-arc-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--theme-1)" />
          <stop offset="100%" stopColor="var(--theme-2)" />
        </linearGradient>
      </defs>
      {/* Recessed arc track */}
      <path
        d={trackPath}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        className="text-neutral-300/80 dark:text-white/10"
      />
      {/* Active theme-gradient arc */}
      {activePath && (
        <path
          d={activePath}
          fill="none"
          stroke="url(#still-arc-grad)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      )}
      {/* Touch hit-area */}
      <path d={trackPath} fill="none" stroke="transparent" strokeWidth="28" strokeLinecap="round" />
      {/* Embossed scrubber thumb */}
      <circle
        cx={pCur.x}
        cy={pCur.y}
        r="8"
        className="fill-white dark:fill-neutral-900"
        stroke="var(--theme-1)"
        strokeWidth="3.5"
      />
    </svg>
  );
};
