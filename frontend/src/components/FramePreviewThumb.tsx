import React from 'react';
import { FrameTemplate } from '../types/photobooth';

interface FramePreviewThumbProps {
  frame: FrameTemplate;
  selected?: boolean;
  tintColor?: string;
}

export const FramePreviewThumb: React.FC<FramePreviewThumbProps> = ({
  frame,
  selected = false,
  tintColor = '#0f47b0',
}) => {
  const maxDim = 132;
  const scale = Math.min(maxDim / frame.width, maxDim / frame.height);
  const w = Math.round(frame.width * scale);
  const h = Math.round(frame.height * scale);
  const isDreamy = frame.id === 'dreamy-5';

  return (
    <div
      className={`relative flex items-center justify-center bg-[#fcfbf8] border rounded-[4px] overflow-hidden transition-all duration-200 ${
        selected ? 'border-prussian shadow-md -translate-y-0.5' : 'border-[#cbd5e6] shadow-sm'
      }`}
      style={{ width: w, height: h }}
    >
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${frame.width} ${frame.height}`}
        className="block"
        aria-hidden="true"
      >
        <rect width={frame.width} height={frame.height} fill="#fcfbf8" />
        {isDreamy && (
          <>
            <rect x={0} y={0} width={700} height={frame.height} fill="#dce6f4" />
            {/* Dedicated zero-overlap middle editorial ribbon */}
            <rect x={708} y={468} width={720} height={104} fill="#f4f6fa" />
            <line x1={740} y1={520} x2={1396} y2={520} stroke="#b6c4da" strokeWidth={12} strokeDasharray="36 200" />
          </>
        )}
        {frame.slots.map((slot, idx) => (
          <rect
            key={idx}
            x={slot.x}
            y={slot.y}
            width={slot.width}
            height={slot.height}
            fill={tintColor}
            rx={isDreamy ? 2 : 4}
          />
        ))}
      </svg>
    </div>
  );
};
