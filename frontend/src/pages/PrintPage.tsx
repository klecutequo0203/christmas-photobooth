import React from 'react';
import { PaperCanvas } from '../components/PaperCanvas';
import { PrinterSlotStage } from '../components/PrinterSlotStage';

interface PrintPageProps {
  printedImageUrl: string;
  snowEnabled: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSnow: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onComplete: () => void;
}

export const PrintPage: React.FC<PrintPageProps> = ({
  printedImageUrl,
  snowEnabled,
  soundEnabled,
  musicEnabled,
  onToggleSnow,
  onToggleSound,
  onToggleMusic,
  onComplete,
}) => {
  return (
    <PaperCanvas
      stepLabel="Step 3 of 4 · Printing"
      snowEnabled={snowEnabled}
      soundEnabled={soundEnabled}
      musicEnabled={musicEnabled}
      onToggleSnow={onToggleSnow}
      onToggleSound={onToggleSound}
      onToggleMusic={onToggleMusic}
      className="justify-center"
    >
      <PrinterSlotStage
        imageDataUrl={printedImageUrl}
        soundEnabled={soundEnabled}
        onComplete={onComplete}
      />
    </PaperCanvas>
  );
};
