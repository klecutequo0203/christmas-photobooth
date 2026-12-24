import React from 'react';
import { PolishFinish } from '../types/photobooth';
import { useTiltPolish } from '../hooks/useTiltPolish';

interface TiltPolishCardProps {
  imageDataUrl: string;
  alt: string;
  finish?: PolishFinish;
  className?: string;
}

/**
 * Finished photo card with cursor-following 3D tilt leaning + dynamic glossy/pearl polish sheen.
 */
export const TiltPolishCard: React.FC<TiltPolishCardProps> = ({
  imageDataUrl,
  alt,
  finish = 'glossy',
  className = '',
}) => {
  const { tilt, handlePointerMove, handlePointerLeave } = useTiltPolish(15);

  const shadowCss = `${tilt.shadowX.toFixed(1)}px ${tilt.shadowY.toFixed(1)}px 48px rgba(10, 32, 78, ${
    tilt.isHovering ? '0.32' : '0.20'
  })`;

  const sheenAngle = 112 + (tilt.glareX - 50) * 0.8;
  const glareStrength = finish === 'matte' ? 0.14 : finish === 'pearl' ? 0.95 : 1.05;

  return (
    <div
      className={`flex items-center justify-center ${className}`}
      style={{ perspective: '1150px' }}
    >
      <div
        onPointerDown={handlePointerMove}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerLeave}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        data-testid="tilt-polish-card"
        style={{
          transform: `rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(
            2
          )}deg) scale(${tilt.isHovering ? 1.03 : 1})`,
          boxShadow: shadowCss,
          transformStyle: 'preserve-3d',
          willChange: 'transform, box-shadow',
        }}
        className="relative inline-block cursor-pointer select-none touch-none transition-shadow duration-150"
      >
        <img
          src={imageDataUrl}
          alt={alt}
          draggable={false}
          className="block max-h-[60vh] max-w-[84vw] sm:max-w-[520px] w-auto h-auto pointer-events-none"
        />

        {/* Specular radial polish glare that glides across the glossy print */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: tilt.glareOpacity * glareStrength,
            background: `radial-gradient(circle at ${tilt.glareX.toFixed(1)}% ${tilt.glareY.toFixed(
              1
            )}%, rgba(255,255,255,0.72) 0%, rgba(226,240,255,0.24) 30%, rgba(255,255,255,0) 62%)`,
            mixBlendMode: 'screen',
          }}
          aria-hidden="true"
        />

        {/* Diagonal lacquer sheen OR subtle iridescent pearl luster */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: tilt.glareOpacity * (finish === 'pearl' ? 0.72 : finish === 'glossy' ? 0.58 : 0.1),
            background:
              finish === 'pearl'
                ? `linear-gradient(${sheenAngle.toFixed(
                    1
                  )}deg, rgba(255,255,255,0) 18%, rgba(196,225,255,0.42) 38%, rgba(255,224,244,0.34) 50%, rgba(212,248,255,0.36) 62%, rgba(255,255,255,0) 80%)`
                : `linear-gradient(${sheenAngle.toFixed(
                    1
                  )}deg, rgba(255,255,255,0) 24%, rgba(255,255,255,0.38) 48%, rgba(210,232,255,0.18) 54%, rgba(255,255,255,0) 76%)`,
            mixBlendMode: 'overlay',
          }}
          aria-hidden="true"
        />

        {/* Glossy specular sheen without a boxy border so scalloped stamp edges stay crisp */}
      </div>
    </div>
  );
};
