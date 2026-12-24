import React from 'react';
import { AppMode } from '../types/photobooth';
import { PaperCanvas } from '../components/PaperCanvas';

interface HomePageProps {
  snowEnabled: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSnow: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onSelectMode: (mode: AppMode) => void;
}

/** Floating Y2K sample stamp strip featuring extracted Snoopy, Halftone Star & Comic !! */
const Y2kSampleShowcase: React.FC = () => (
  <div className="relative animate-gentle-sway select-none pt-10" aria-hidden="true">
    <img
      src="/api/assets/stickers/y2k-snoopy-sleep.png"
      alt=""
      className="relative z-20 mx-auto -mb-3 w-36 drop-shadow-[0_4px_10px_rgba(12,30,72,0.22)]"
    />

    <div className="relative drop-shadow-[0_24px_46px_rgba(8,28,74,0.28)]">
      <div className="w-[208px] bg-[#0b2f78] p-3 pb-5 border-[1.5px] border-dashed border-[#d9e7ff]/45">
        <div className="space-y-2">
          {[
            'from-[#dce9fb] via-[#2c64c7] to-[#0a2d76]',
            'from-[#143d93] via-[#5c92e2] to-[#eef4fd]',
            'from-[#e8f0fc] via-[#1c52b5] to-[#08225e]',
          ].map((grad, idx) => (
            <div
              key={idx}
              className={`relative h-[106px] w-full bg-gradient-to-br ${grad} overflow-hidden border border-white/25`}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_28%,rgba(255,255,255,0.58),transparent_52%)]" />
              {idx === 0 && (
                <img
                  src="/api/assets/stickers/y2k-halftone-star.png"
                  alt=""
                  className="w-16 mx-auto mt-4 opacity-90"
                  style={{ filter: 'invert(1) brightness(1.8)' }}
                />
              )}
              {idx === 1 && (
                <img
                  src="/api/assets/stickers/y2k-cyber-18.png"
                  alt=""
                  className="w-28 mx-auto mt-7 opacity-95"
                  style={{ filter: 'invert(1) brightness(1.8)' }}
                />
              )}
              {idx === 2 && (
                <img
                  src="/api/assets/stickers/y2k-triple-halftone.png"
                  alt=""
                  className="h-24 mx-auto mt-1 opacity-95"
                  style={{ filter: 'invert(1) brightness(1.8)' }}
                />
              )}
            </div>
          ))}
        </div>

        <div className="pt-2.5 text-center font-serif italic text-[19px] leading-none text-[#f4f8ff]">
          kle&apos;s photobooth
        </div>
        <div className="text-center font-mono text-[8px] tracking-[0.2em] text-sky-200/80 mt-1">
          DEC 24 · 2000
        </div>
      </div>

      <img
        src="/api/assets/stickers/y2k-halftone-sparkle.png"
        alt=""
        className="absolute -top-4 -right-6 w-12 z-20"
        style={{ filter: 'invert(1) brightness(1.6) drop-shadow(0 0 8px rgba(140,200,255,0.85))' }}
      />
      <img
        src="/api/assets/stickers/y2k-comic-bang.png"
        alt=""
        className="absolute -bottom-3 -left-7 w-11 z-20 -rotate-12 drop-shadow-md"
      />
    </div>
  </div>
);

export const HomePage: React.FC<HomePageProps> = ({
  snowEnabled,
  soundEnabled,
  musicEnabled,
  onToggleSnow,
  onToggleSound,
  onToggleMusic,
  onSelectMode,
}) => {
  return (
    <PaperCanvas
      snowEnabled={snowEnabled}
      soundEnabled={soundEnabled}
      musicEnabled={musicEnabled}
      onToggleSnow={onToggleSnow}
      onToggleSound={onToggleSound}
      onToggleMusic={onToggleMusic}
      className="justify-center"
    >
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-[1.25fr_0.75fr] gap-10 lg:gap-12 items-center py-4">
        <div className="flex flex-col items-center md:items-start text-center md:text-left gap-7">
          <div className="flex flex-col items-center md:items-start gap-2">
            <div className="inline-flex items-center gap-2 border border-[#0b2f78] bg-white/80 px-2.5 py-1">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="mono-label text-[9.5px] text-prussian font-medium">
                REC // WINTER.2000
              </span>
            </div>

            <h1 className="mt-2">
              <span className="block font-serif italic font-semibold text-[42px] sm:text-[58px] leading-[0.95] text-prussian">
                kle&apos;s photobooth
              </span>
              <span className="block font-display font-extrabold text-[40px] sm:text-[54px] leading-[0.98] tracking-tight text-[#111a2e] uppercase">
                Winter Booth
              </span>
            </h1>
          </div>

          {/* Restored Y2K Beveled Chrome Launch Window Buttons on Home */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
            <button
              type="button"
              onClick={() => onSelectMode('camera')}
              className="group y2k-window text-left transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_rgba(11,47,120,0.2)]"
            >
              <div className="y2k-titlebar px-3 py-1.5 flex items-center justify-between">
                <span className="mono-label text-[9px] text-ink font-medium">01 // CAM.EXE</span>
                <span className="mono-label text-[9px] text-prussian">●</span>
              </div>
              <div className="p-5 flex items-center gap-4">
                <img
                  src="/api/assets/stickers/y2k-cyber-18.png"
                  alt=""
                  className="w-14 h-14 object-contain transition-transform group-hover:scale-110"
                />
                <div>
                  <h2 className="font-display font-bold text-base uppercase text-[#111a2e]">
                    Take Pictures
                  </h2>
                  <p className="mono-label text-[9px] text-ink-muted mt-1">Device Camera</p>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode('upload')}
              className="group y2k-window text-left transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_rgba(11,47,120,0.2)]"
            >
              <div className="y2k-titlebar px-3 py-1.5 flex items-center justify-between">
                <span className="mono-label text-[9px] text-ink font-medium">02 // IMPORT</span>
                <span className="mono-label text-[9px] text-prussian">↗</span>
              </div>
              <div className="p-5 flex items-center gap-4">
                <img
                  src="/api/assets/stickers/y2k-halftone-star.png"
                  alt=""
                  className="w-12 h-12 object-contain transition-transform group-hover:rotate-12 group-hover:scale-110"
                />
                <div>
                  <h2 className="font-display font-bold text-base uppercase text-[#111a2e]">
                    Upload Photos
                  </h2>
                  <p className="mono-label text-[9px] text-ink-muted mt-1">3–6 Saved Cuts</p>
                </div>
              </div>
            </button>
          </div>
        </div>

        <div className="hidden md:flex items-center justify-center">
          <Y2kSampleShowcase />
        </div>
      </div>
    </PaperCanvas>
  );
};
