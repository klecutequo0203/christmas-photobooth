import React, { useState } from 'react';

interface SmoothSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  defaultValue: number;
  suffix?: string;
  bipolar?: boolean;
  onChange: (value: number) => void;
}

/**
 * Tactile, silky-smooth slider with active progress track, center zero-tick for bipolar
 * adjustments, floating value readout while dragging, and double-click to reset.
 */
export const SmoothSlider: React.FC<SmoothSliderProps> = ({
  label,
  value,
  min,
  max,
  defaultValue,
  suffix = '',
  bipolar = false,
  onChange,
}) => {
  const [dragging, setDragging] = useState(false);

  const range = Math.max(1, max - min);
  const pct = Math.max(0, Math.min(100, ((value - min) / range) * 100));
  const zeroPct = bipolar ? ((0 - min) / range) * 100 : 0;
  const fillLeft = bipolar ? Math.min(pct, zeroPct) : 0;
  const fillWidth = bipolar ? Math.abs(pct - zeroPct) : pct;

  return (
    <div className="grid grid-cols-[88px_1fr_38px] items-center gap-3 select-none">
      <button
        type="button"
        title={`Double-click to reset ${label} (${defaultValue}${suffix})`}
        onDoubleClick={() => onChange(defaultValue)}
        className="mono-label text-[10px] text-ink-muted hover:text-prussian text-left transition-colors cursor-pointer"
      >
        {label}
      </button>

      <div className="relative flex items-center h-6">
        {/* Base track */}
        <div className="absolute left-0 right-0 h-[2px] rounded-full bg-[#d4cfc3]" />

        {/* Center origin tick for Exposure / Contrast */}
        {bipolar && (
          <div
            className="absolute top-1/2 -translate-y-1/2 w-[1.5px] h-2.5 bg-[#b2ab9d]"
            style={{ left: `${zeroPct}%` }}
            aria-hidden="true"
          />
        )}

        {/* Active filled progress track */}
        <div
          className="absolute h-[2.5px] rounded-full bg-prussian transition-[left,width] duration-75 ease-out"
          style={{
            left: `${fillLeft}%`,
            width: `${fillWidth}%`,
          }}
          aria-hidden="true"
        />

        {/* Visual jewel diamond thumb */}
        <div
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[11px] h-[11px] rotate-45 bg-prussian border-[1.5px] border-[#fbfaf6] shadow-[0_1px_5px_rgba(11,47,120,0.42)] transition-transform duration-100 ease-out ${
            dragging ? 'scale-125 ring-4 ring-prussian/15' : 'hover:scale-115'
          }`}
          style={{ left: `${pct}%` }}
          aria-hidden="true"
        />

        {/* Floating value badge while actively sliding */}
        {dragging && (
          <div
            className="pointer-events-none absolute -top-6 -translate-x-1/2 px-1.5 py-0.5 rounded bg-prussian text-white font-mono text-[9.5px] shadow-md whitespace-nowrap"
            style={{ left: `${pct}%` }}
          >
            {value > 0 && bipolar ? `+${value}` : value}
            {suffix}
          </div>
        )}

        <input
          type="range"
          min={min}
          max={max}
          value={value}
          aria-label={label}
          onChange={(e) => onChange(Number(e.target.value))}
          onPointerDown={() => setDragging(true)}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onTouchStart={() => setDragging(true)}
          onTouchEnd={() => setDragging(false)}
          onBlur={() => setDragging(false)}
          onDoubleClick={() => onChange(defaultValue)}
          className="smooth-range-input relative z-10 w-full h-6 m-0"
        />
      </div>

      <span className="font-mono text-[10px] text-right text-ink-muted tabular-nums">
        {value > 0 && bipolar ? `+${value}` : value}
        {suffix}
      </span>
    </div>
  );
};
