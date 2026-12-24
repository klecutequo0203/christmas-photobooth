import React from 'react';
import { AppMode, FrameTemplate } from '../types/photobooth';
import { PaperCanvas } from '../components/PaperCanvas';
import { FramePreviewThumb } from '../components/FramePreviewThumb';

interface FrameSelectPageProps {
  mode: AppMode;
  frames: FrameTemplate[];
  selectedFrameId: string;
  snowEnabled: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSnow: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onSelectFrame: (frame: FrameTemplate) => void;
  onBack: () => void;
}

export const FrameSelectPage: React.FC<FrameSelectPageProps> = ({
  mode,
  frames,
  selectedFrameId,
  snowEnabled,
  soundEnabled,
  musicEnabled,
  onToggleSnow,
  onToggleSound,
  onToggleMusic,
  onSelectFrame,
  onBack,
}) => {
  return (
    <PaperCanvas
      stepLabel="STEP 01 / 04"
      snowEnabled={snowEnabled}
      soundEnabled={soundEnabled}
      musicEnabled={musicEnabled}
      onToggleSnow={onToggleSnow}
      onToggleSound={onToggleSound}
      onToggleMusic={onToggleMusic}
      className="justify-center"
    >
      <div className="w-full max-w-5xl flex flex-col items-center gap-8">
        <div className="text-center">
          <span className="mono-label text-[10px] text-prussian">
            {mode === 'camera' ? 'CAMERA MODE' : 'UPLOAD MODE'} // 3 TO 6 CUTS
          </span>
          <h1 className="font-display font-extrabold text-[36px] sm:text-[50px] uppercase tracking-tight text-[#111a2e] leading-[1.06] mt-1">
            Choose Your Frame
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 w-full">
          {frames.map((frame) => {
            const isSelected = frame.id === selectedFrameId;
            return (
              <button
                key={frame.id}
                type="button"
                onClick={() => onSelectFrame(frame)}
                className={`group y2k-window text-center transition-all duration-150 hover:-translate-y-1.5 hover:shadow-[8px_8px_0_rgba(11,47,120,0.2)] ${
                  isSelected ? 'ring-2 ring-prussian' : ''
                }`}
              >
                <div className="y2k-titlebar px-2.5 py-1 flex items-center justify-between">
                  <span className="mono-label text-[8.5px] text-ink">
                    0{frame.photoCount} CUTS
                  </span>
                  {isSelected && <span className="w-2 h-2 rounded-full bg-prussian" />}
                </div>
                <div className="px-3 py-5 flex flex-col items-center gap-3">
                  <div className="h-[136px] flex items-center justify-center">
                    <FramePreviewThumb frame={frame} selected={isSelected} />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm uppercase text-[#111a2e]">
                      {frame.name}
                    </div>
                    <div className="font-serif italic text-sm text-ink-muted">
                      {frame.subtitle}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onBack}
          className="y2k-btn-chrome px-5 py-2 mono-label text-[10px] text-ink"
        >
          ← BACK HOME
        </button>
      </div>
    </PaperCanvas>
  );
};
