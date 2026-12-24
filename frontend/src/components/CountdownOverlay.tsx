import React from 'react';

interface CountdownOverlayProps {
  value: number | null;
  flashing: boolean;
}

/**
 * Hand-drawn brush-stroke countdown numbers ("3", "2", "1") centered on the Polaroid frame.
 */
export const CountdownOverlay: React.FC<CountdownOverlayProps> = ({ value, flashing }) => {
  return (
    <>
      {value !== null && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
          aria-live="assertive"
        >
          <span
            key={value}
            className="select-none font-script text-[130px] sm:text-[156px] leading-none text-white drop-shadow-[0_4px_18px_rgba(7,30,79,0.55)] animate-pulse"
            style={{
              WebkitTextStroke: '2px rgba(255,255,255,0.9)',
            }}
          >
            {value}
          </span>
        </div>
      )}

      {flashing && (
        <div
          className="pointer-events-none absolute inset-0 bg-white z-30 animate-shutter-flash"
          aria-hidden="true"
        />
      )}
    </>
  );
};
