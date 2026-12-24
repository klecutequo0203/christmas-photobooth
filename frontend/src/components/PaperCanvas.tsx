import React from 'react';
import { AmbientSnow } from './AmbientSnow';

interface PaperCanvasProps {
  children: React.ReactNode;
  stepLabel?: string;
  className?: string;
  compactTop?: boolean;
  snowEnabled?: boolean;
  soundEnabled?: boolean;
  musicEnabled?: boolean;
  onToggleSnow?: () => void;
  onToggleSound?: () => void;
  onToggleMusic?: () => void;
}

export const PaperCanvas: React.FC<PaperCanvasProps> = ({
  children,
  stepLabel,
  className = '',
  compactTop = false,
  snowEnabled = false,
  soundEnabled = false,
  musicEnabled = false,
  onToggleSnow,
  onToggleSound,
  onToggleMusic,
}) => {
  return (
    <div className="paper-surface relative min-h-screen w-full overflow-x-hidden flex flex-col">
      <AmbientSnow enabled={snowEnabled} />

      {/* Background-removed Y2K halftone & cyber ornaments floating gently in the margins */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <img
          src="/api/assets/stickers/y2k-halftone-sparkle.png"
          alt=""
          className="animate-subtle-drift absolute top-[10%] left-[4%] w-16 opacity-[0.18]"
          style={{ animationDelay: '0s' }}
        />
        <img
          src="/api/assets/stickers/y2k-triple-halftone.png"
          alt=""
          className="animate-subtle-drift absolute top-[14%] right-[4%] w-20 opacity-[0.20]"
          style={{ animationDelay: '1.4s' }}
        />
        <img
          src="/api/assets/stickers/y2k-halftone-star.png"
          alt=""
          className="animate-subtle-drift absolute bottom-[8%] left-[5%] w-24 opacity-[0.10]"
          style={{ animationDelay: '2.2s' }}
        />
        <img
          src="/api/assets/stickers/y2k-cyber-18.png"
          alt=""
          className="animate-subtle-drift absolute bottom-[11%] right-[5%] w-24 opacity-[0.14]"
          style={{ animationDelay: '0.9s' }}
        />
      </div>

      {/* Soft Frosted Glass Header Bar */}
      <header className="relative z-20 flex items-center justify-between gap-2 px-3 sm:px-6 h-12 ui-header-glass">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-block w-2.5 h-2.5 shrink-0 rounded-full bg-gradient-to-br from-[#4f86f5] to-[#0c2f7d] shadow-[0_0_8px_rgba(35,95,212,0.45)]" />
          <span className="font-serif italic font-semibold text-[16px] sm:text-[19px] leading-none text-[#152038] whitespace-nowrap">
            kle&apos;s photobooth
          </span>
          <span className="hidden lg:inline mono-label text-[9.5px] text-ink-muted whitespace-nowrap">
            // WINTER.2000
          </span>
        </div>

        {stepLabel && (
          <span className="hidden md:inline mono-label text-[10px] text-[#1c2f56] font-medium tracking-[0.18em] whitespace-nowrap">
            {stepLabel}
          </span>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onToggleMusic && (
            <button
              type="button"
              onClick={onToggleMusic}
              className={`px-2.5 sm:px-3 py-1 text-[9.5px] sm:text-[10px] whitespace-nowrap ${
                musicEnabled ? 'btn-solid' : 'btn-outline'
              }`}
              aria-pressed={musicEnabled}
            >
              ♪ {musicEnabled ? 'On' : 'Off'}
            </button>
          )}
          {onToggleSnow && (
            <button
              type="button"
              onClick={onToggleSnow}
              className={`px-2.5 sm:px-3 py-1 text-[9.5px] sm:text-[10px] whitespace-nowrap ${
                snowEnabled ? 'btn-solid' : 'btn-outline'
              }`}
            >
              Snow {snowEnabled ? 'On' : 'Off'}
            </button>
          )}
          {onToggleSound && (
            <button
              type="button"
              onClick={onToggleSound}
              className={`px-2.5 sm:px-3 py-1 text-[9.5px] sm:text-[10px] whitespace-nowrap ${
                soundEnabled ? 'btn-solid' : 'btn-outline'
              }`}
            >
              SFX {soundEnabled ? 'On' : 'Off'}
            </button>
          )}
        </div>
      </header>

      <main
        className={`relative z-10 flex-1 flex flex-col items-center w-full max-w-6xl mx-auto px-4 sm:px-6 ${
          compactTop ? 'pt-5 pb-8' : 'pt-6 pb-12'
        } ${className}`}
      >
        {children}
      </main>
    </div>
  );
};
