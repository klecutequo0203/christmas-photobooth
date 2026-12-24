import React, { useEffect, useState } from 'react';
import { playHolidayChime } from '../utils/soundFx';

interface PrinterSlotStageProps {
  imageDataUrl: string;
  soundEnabled?: boolean;
  onComplete: () => void;
}

/**
 * Detailed, realistic Y2K brushed-chrome & Prussian-blue thermal photobooth printer
 * feeding the print downward out of a recessed mouth with cast contact shadow & defrosting reveal.
 */
export const PrinterSlotStage: React.FC<PrinterSlotStageProps> = ({
  imageDataUrl,
  soundEnabled = false,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0); // 0..1

  useEffect(() => {
    const start = performance.now();
    const totalMs = 3800;
    let raf = 0;
    let done = false;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.max(0, Math.min(1, elapsed / totalMs));
      setProgress(t);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else if (!done) {
        done = true;
        playHolidayChime(soundEnabled);
        window.setTimeout(onComplete, 520);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete, soundEnabled]);

  const defrostFactor = Math.max(0, Math.min(1, (progress - 0.18) / 0.78));
  const blurPx = (1 - defrostFactor) * 14;
  const veilOpacity = (1 - defrostFactor) * 0.76;
  const statusPct = Math.round(progress * 100);
  const statusLabel =
    progress < 0.25
      ? 'FEEDING PAPER...'
      : progress < 0.58
      ? 'DEVELOPING INK...'
      : progress < 0.92
      ? 'DEFROSTING...'
      : 'PRINT READY';

  return (
    <div className="flex flex-col items-center justify-center w-full py-5 sm:py-8 gap-7">
      <div className="relative flex flex-col items-center w-full max-w-[520px]">
        {/* Realistic Metallic Y2K Thermal Printer Unit */}
        <div
          className="relative z-30 w-full max-w-[336px] sm:max-w-[436px] select-none"
          aria-hidden="true"
        >
          {/* Top anodized housing shell */}
          <div className="relative h-[68px] sm:h-[76px] rounded-t-[6px] border border-[#0c1d42] bg-gradient-to-b from-[#f6f9fd] via-[#c9d4e6] to-[#98a9c6] shadow-[0_14px_28px_rgba(8,26,68,0.28),inset_0_2px_1px_rgba(255,255,255,0.95),inset_0_-3px_6px_rgba(11,47,120,0.22)] px-4 sm:px-5 flex flex-col justify-between py-2.5">
            {/* 4 Corner machined screw rivets */}
            <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-gradient-to-br from-white to-[#6d7f9f] border border-[#3a4a68]/60 shadow-inner" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-gradient-to-br from-white to-[#6d7f9f] border border-[#3a4a68]/60 shadow-inner" />
            <span className="absolute bottom-2 left-2 w-2 h-2 rounded-full bg-gradient-to-br from-white to-[#6d7f9f] border border-[#3a4a68]/60 shadow-inner" />
            <span className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-gradient-to-br from-white to-[#6d7f9f] border border-[#3a4a68]/60 shadow-inner" />

            {/* Subtle top hairline seam */}
            <div className="flex items-center justify-between px-3">
              {/* Left cooling vent grille */}
              <div className="flex items-center gap-1">
                {Array.from({ length: 8 }).map((_, i) => (
                  <span
                    key={i}
                    className="w-[3px] h-4 rounded-full bg-[#1a2c4f]/40 shadow-[inset_0_1px_1px_rgba(0,0,0,0.45)]"
                  />
                ))}
              </div>

              {/* Engraved model badge */}
              <div className="flex flex-col items-end">
                <span className="font-mono text-[9px] tracking-[0.22em] text-[#0c2352] font-semibold">
                  KLE&apos;S PHOTOBOOTH // TH-2000
                </span>
                <span className="font-mono text-[7.5px] tracking-[0.18em] text-[#354c7a]">
                  CYANOTYPE THERMAL SERIES
                </span>
              </div>
            </div>

            {/* Lower faceplate bar with dual status LEDs */}
            <div className="flex items-center justify-between px-3 pt-1 border-t border-[#1e2f52]/20">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)] border border-[#0b4b38]" />
                  <span className="font-mono text-[8px] tracking-[0.16em] text-[#15284c]">
                    PWR
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full border border-[#0b2f78] transition-colors ${
                      progress > 0.92
                        ? 'bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.95)]'
                        : 'bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,1)] animate-pulse'
                    }`}
                  />
                  <span className="font-mono text-[8px] tracking-[0.16em] text-[#15284c]">
                    {progress > 0.92 ? 'READY' : 'PRINT'}
                  </span>
                </div>
              </div>

              <span className="font-mono text-[8.5px] tracking-[0.14em] text-[#0b2f78] font-semibold tabular-nums">
                {String(statusPct).padStart(3, '0')}%
              </span>
            </div>
          </div>

          {/* Dark recessed Prussian-blue dispenser lip & paper slot mouth */}
          <div className="relative h-6 rounded-b-[4px] border-x border-b border-[#061533] bg-gradient-to-b from-[#0b2f78] via-[#071c4a] to-[#040d24] shadow-[0_10px_22px_rgba(4,13,36,0.42)] flex items-center justify-center">
            {/* Inner slot opening */}
            <div className="w-[90%] h-2.5 rounded-full bg-[#020713] shadow-[inset_0_3px_5px_rgba(0,0,0,0.95),0_1px_0_rgba(148,188,255,0.28)] relative overflow-hidden">
              {/* Soft icy cyan glow radiating inside mouth while feeding */}
              <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: progress > 0.92 ? 0.1 : 0.65,
                  background:
                    'linear-gradient(90deg, transparent 5%, rgba(125,211,252,0.45) 50%, transparent 95%)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Emerging print clipped right under the printer mouth */}
        <div className="relative -mt-2 w-full overflow-hidden flex justify-center pt-1 pb-6">
          <div className="relative animate-print-feed max-h-[58vh]">
            <img
              src={imageDataUrl}
              alt="Printing your photobooth frame"
              className="block max-h-[55vh] max-w-[82vw] sm:max-w-[400px] w-auto shadow-[0_24px_48px_rgba(8,32,78,0.28)] select-none"
              style={{
                filter: `blur(${blurPx.toFixed(2)}px) saturate(${(0.28 + defrostFactor * 0.72).toFixed(2)}) brightness(${(1.2 - defrostFactor * 0.2).toFixed(2)})`,
              }}
            />

            {/* Realistic cast contact shadow from printer lip onto emerging paper */}
            <div
              className="pointer-events-none absolute top-0 left-0 right-0 h-10"
              style={{
                background:
                  'linear-gradient(180deg, rgba(4,12,32,0.58) 0%, rgba(8,26,64,0.22) 45%, rgba(8,26,64,0) 100%)',
              }}
              aria-hidden="true"
            />

            {/* Organic radial icy frost haze clearing outward */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                opacity: veilOpacity,
                background:
                  'radial-gradient(circle at 50% 38%, rgba(255,255,255,0.34) 0%, rgba(226,239,255,0.72) 55%, rgba(248,252,255,0.95) 100%)',
              }}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Status Readout + Progress + Sharp Skip Button */}
      <div className="flex flex-col items-center gap-3.5">
        <div className="flex flex-col items-center gap-2">
          <span className="mono-label tracking-[0.24em] text-prussian font-medium animate-defrost-pulse">
            {statusLabel}
          </span>
          <div className="w-48 h-[3px] bg-[#cbd5e6] overflow-hidden">
            <div
              className="h-full bg-prussian transition-[width] duration-75"
              style={{ width: `${statusPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="btn-outline px-4 py-1.5 text-[10px]"
        >
          SKIP ANIMATION
        </button>
      </div>
    </div>
  );
};
