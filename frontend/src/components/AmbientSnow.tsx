import React, { useMemo } from 'react';
import { Y2K_SPARKLE_STAR_URLS } from '../engine/stickerPaths';

interface AmbientSnowProps {
  enabled: boolean;
}

/**
 * Pure-white drifting snow orbs + extracted Y2K star glints.
 */
export const AmbientSnow: React.FC<AmbientSnowProps> = ({ enabled }) => {
  const items = useMemo(
    () =>
      Array.from({ length: 22 }).map((_, i) => ({
        kind: i % 3 === 0 ? 'glint' : 'orb',
        src: Y2K_SPARKLE_STAR_URLS[i % Y2K_SPARKLE_STAR_URLS.length],
        left: `${((i * 47 + 5) % 96) + 2}%`,
        size: i % 3 === 0 ? 11 + (i % 3) * 4 : 5 + (i % 4) * 2.5,
        duration: `${11 + (i % 7) * 2.6}s`,
        delay: `-${(i * 1.7) % 16}s`,
        drift: `${(i % 2 === 0 ? 1 : -1) * (16 + (i % 5) * 9)}px`,
        alpha: (0.45 + (i % 4) * 0.13).toFixed(2),
      })),
    []
  );

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-[1]" aria-hidden="true">
      {items.map((f, i) =>
        f.kind === 'glint' ? (
          <img
            key={i}
            src={f.src}
            alt=""
            className="ambient-flake absolute opacity-45"
            style={
              {
                left: f.left,
                top: 0,
                width: f.size * 1.4,
                height: 'auto',
                filter: 'brightness(0) invert(1) drop-shadow(0 0 4px rgba(255,255,255,0.8))',
                animationDuration: f.duration,
                animationDelay: f.delay,
                '--snow-drift': f.drift,
                '--snow-alpha': f.alpha,
              } as React.CSSProperties
            }
          />
        ) : (
          <span
            key={i}
            className="ambient-flake absolute rounded-full"
            style={
              {
                left: f.left,
                top: 0,
                width: f.size,
                height: f.size,
                background:
                  'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.6) 55%, rgba(255,255,255,0) 100%)',
                boxShadow: '0 0 6px rgba(255,255,255,0.55)',
                animationDuration: f.duration,
                animationDelay: f.delay,
                '--snow-drift': f.drift,
                '--snow-alpha': f.alpha,
              } as React.CSSProperties
            }
          />
        )
      )}
    </div>
  );
};
