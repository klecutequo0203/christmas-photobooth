import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playHolidayChime } from '../utils/soundFx';

interface PrinterSlotStageProps {
  imageDataUrl: string;
  soundEnabled?: boolean;
  onComplete: () => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothFeedCurve(t: number): number {
  // Gentle ramp on first 8% and last 10%, steady linear thermal-roller extrusion in the middle
  const a = 0.08;
  const b = 0.9;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // Normalize trapezoidal speed profile so total area = 1
  const areaNorm = 1 - 0.5 * a - 0.5 * (1 - b);
  let raw = 0;
  if (t < a) {
    raw = (0.5 * t * t) / a;
  } else if (t <= b) {
    raw = 0.5 * a + (t - a);
  } else {
    const u = 1 - t;
    raw = areaNorm - (0.5 * u * u) / (1 - b);
  }
  return clamp(raw / areaNorm, 0, 1);
}

/**
 * Detailed Y2K brushed-chrome & Prussian-blue thermal photobooth printer
 * with steady visible mechanical roller slide-out, iOS-safe GPU compositing
 * (no per-frame blur() jank), and center-outward thermal defrost reveal.
 */
export const PrinterSlotStage: React.FC<PrinterSlotStageProps> = ({
  imageDataUrl,
  soundEnabled = false,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0); // 0..1
  const [imgReady, setImgReady] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  const soundEnabledRef = useRef(soundEnabled);
  const rafRef = useRef<number>(0);
  const completeTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const markImgReady = useCallback(() => {
    const img = imgRef.current;
    if (img && typeof img.decode === 'function') {
      void img
        .decode()
        .catch(() => {})
        .finally(() => setImgReady(true));
    } else {
      setImgReady(true);
    }
  }, []);

  useEffect(() => {
    setImgReady(false);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      markImgReady();
    }
    const fallback = window.setTimeout(() => setImgReady(true), 450);
    return () => window.clearTimeout(fallback);
  }, [imageDataUrl, markImgReady]);

  const finishNow = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (completeTimerRef.current !== null) {
      window.clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    if (!imgReady) return;
    finishedRef.current = false;
    const start = performance.now();
    const totalMs = 4000;

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const elapsed = now - start;
      const t = clamp(elapsed / totalMs, 0, 1);
      setProgress(t);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        playHolidayChime(soundEnabledRef.current);
        completeTimerRef.current = window.setTimeout(() => {
          finishNow();
        }, 480);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      finishedRef.current = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
        completeTimerRef.current = null;
      }
    };
  }, [imgReady, finishNow]);

  // 0.00 -> 0.06: motor warm-up inside mouth; 0.06 -> 0.78: steady visible slide-out; 0.78 -> 0.83: cutter settle
  const feedLinear = clamp((progress - 0.06) / 0.72, 0, 1);
  const feedEased = smoothFeedCurve(feedLinear);
  const stepperPulse =
    feedLinear > 0 && feedLinear < 1
      ? Math.sin(feedLinear * Math.PI * 12) * 0.45
      : 0;
  const settleDrop =
    progress > 0.78 && progress < 0.83
      ? Math.sin(((progress - 0.78) / 0.05) * Math.PI) * 1.2
      : 0;
  const translateYPct = imgReady ? -102 + feedEased * 102 + stepperPulse + settleDrop : -104;

  // Phase 2: Pure GPU-composited center-outward thermal defrost (0.22 -> 0.96)
  const defrostFactor = clamp((progress - 0.22) / 0.74, 0, 1);
  const defrostEased = 1 - Math.pow(1 - defrostFactor, 2.0);
  const imageOpacity = 0.28 + defrostEased * 0.72;
  const clearRadiusPct = defrostEased * 125;
  const veilAlpha = (1 - defrostEased) * 0.88;
  const isFeeding = progress < 0.78;

  const statusPct = Math.round(progress * 100);
  const statusLabel =
    progress < 0.08
      ? 'WARMING HEAD...'
      : progress < 0.78
      ? 'PRINTING...'
      : progress < 0.95
      ? 'DEFROSTING...'
      : 'PRINT READY';

  return (
    <div className="flex flex-col items-center justify-center w-full py-5 sm:py-8 gap-6">
      <div className="relative flex flex-col items-center w-full max-w-[344px] sm:max-w-[440px]">
        {/* Realistic Metallic Y2K Thermal Printer Unit */}
        <div className="relative z-30 w-full select-none" aria-hidden="true">
          <div className="relative h-[68px] sm:h-[76px] rounded-t-[6px] border border-[#0c1d42] bg-gradient-to-b from-[#f6f9fd] via-[#c9d4e6] to-[#98a9c6] shadow-[0_14px_28px_rgba(8,26,68,0.28),inset_0_2px_1px_rgba(255,255,255,0.95),inset_0_-3px_6px_rgba(11,47,120,0.22)] px-4 sm:px-5 flex flex-col justify-between py-2.5">
            <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-gradient-to-br from-white to-[#6d7f9f] border border-[#3a4a68]/60 shadow-inner" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-gradient-to-br from-white to-[#6d7f9f] border border-[#3a4a68]/60 shadow-inner" />
            <span className="absolute bottom-2 left-2 w-2 h-2 rounded-full bg-gradient-to-br from-white to-[#6d7f9f] border border-[#3a4a68]/60 shadow-inner" />
            <span className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-gradient-to-br from-white to-[#6d7f9f] border border-[#3a4a68]/60 shadow-inner" />

            <div className="flex items-center justify-between px-3 gap-2">
              <div className="flex items-center gap-1 shrink-0">
                {Array.from({ length: 8 }).map((_, i) => (
                  <span
                    key={i}
                    className="w-[3px] h-4 rounded-full bg-[#1a2c4f]/40 shadow-[inset_0_1px_1px_rgba(0,0,0,0.45)]"
                  />
                ))}
              </div>

              <div className="flex flex-col items-end min-w-0">
                <span className="font-mono text-[8.5px] sm:text-[9px] tracking-[0.2em] text-[#0c2352] font-semibold truncate">
                  KLE&apos;S PHOTOBOOTH // TH-2000
                </span>
                <span className="font-mono text-[7px] sm:text-[7.5px] tracking-[0.16em] text-[#354c7a]">
                  CYANOTYPE THERMAL SERIES
                </span>
              </div>
            </div>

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
                      progress > 0.95
                        ? 'bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.95)]'
                        : 'bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,1)] animate-pulse'
                    }`}
                  />
                  <span className="font-mono text-[8px] tracking-[0.16em] text-[#15284c]">
                    {progress > 0.95 ? 'READY' : 'PRINT'}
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
            <div className="w-[88%] h-2.5 rounded-full bg-[#020713] shadow-[inset_0_3px_5px_rgba(0,0,0,0.95),0_1px_0_rgba(148,188,255,0.28)] relative overflow-hidden">
              <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: isFeeding ? 0.72 : 0.12,
                  background:
                    'linear-gradient(90deg, transparent 5%, rgba(125,211,252,0.5) 50%, transparent 95%)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Emerging print strictly clipped inside the slot opening (iOS WebKit clip-path + GPU layer) */}
        <div
          className="relative z-20 -mt-1.5 w-[84%] overflow-hidden px-4 pt-1 pb-8 flex justify-center"
          style={{
            clipPath: 'inset(0px)',
            WebkitClipPath: 'inset(0px)',
            transform: 'translateZ(0)',
          }}
        >
          {/* Thermal printhead scanline glowing right at the mouth while paper feeds */}
          <div
            className="pointer-events-none absolute top-0 left-3 right-3 h-[3px] z-30 transition-opacity duration-200"
            style={{
              opacity: isFeeding ? 0.92 : 0,
              background:
                'linear-gradient(90deg, transparent 0%, rgba(210,238,255,0.95) 28%, rgba(255,255,255,1) 50%, rgba(210,238,255,0.95) 72%, transparent 100%)',
              boxShadow: '0 2px 10px rgba(140, 206, 255, 0.85)',
            }}
            aria-hidden="true"
          />

          <div
            data-testid="printer-paper"
            className="relative inline-block max-w-full"
            style={{
              transform: `translate3d(0, ${translateYPct.toFixed(2)}%, 0)`,
              willChange: 'transform',
            }}
          >
            {/* Actual printed image — zero per-frame blur() so iPhone Safari stays locked at 60fps */}
            <img
              ref={imgRef}
              src={imageDataUrl}
              alt="Printing your photobooth frame"
              draggable={false}
              onLoad={markImgReady}
              className="block max-h-[52vh] max-w-full w-auto h-auto select-none drop-shadow-[0_18px_32px_rgba(8,32,78,0.26)]"
              style={{ opacity: imageOpacity }}
            />

            {/* Center-outward icy frosted thermal defrost veil */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                opacity: veilAlpha,
                background: `radial-gradient(ellipse at 50% 44%, rgba(244,249,255,0) ${Math.max(
                  0,
                  clearRadiusPct - 32
                ).toFixed(1)}%, rgba(232,243,255,0.72) ${clearRadiusPct.toFixed(
                  1
                )}%, rgba(248,252,255,0.96) ${(clearRadiusPct + 26).toFixed(1)}%)`,
              }}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Status Readout + Progress + Clean Skip Button */}
      <div className="flex flex-col items-center gap-3.5">
        <div className="flex flex-col items-center gap-2">
          <span className="mono-label tracking-[0.24em] text-prussian font-medium animate-defrost-pulse">
            {statusLabel}
          </span>
          <div className="w-48 h-[3px] rounded-full bg-[#cbd5e6] overflow-hidden">
            <div
              className="h-full bg-prussian rounded-full transition-[width] duration-75"
              style={{ width: `${statusPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={finishNow}
          className="btn-outline px-4 py-1.5 text-[11px]"
        >
          Skip animation
        </button>
      </div>
    </div>
  );
};
