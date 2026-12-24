import React, { useState } from 'react';
import { CustomizeState, FrameTemplate, PolishFinish, SavedPrint } from '../types/photobooth';
import { PaperCanvas } from '../components/PaperCanvas';
import { TiltPolishCard } from '../components/TiltPolishCard';
import { savePrintToBackend } from '../api/client';

interface ResultPageProps {
  printedImageUrl: string;
  frame: FrameTemplate;
  customize: CustomizeState;
  snowEnabled: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSnow: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onBackToCustomize: () => void;
  onGoHome: () => void;
}

const FINISH_OPTIONS: { id: PolishFinish; label: string }[] = [
  { id: 'glossy', label: 'Glossy Polish' },
  { id: 'pearl', label: 'Pearl Holo' },
  { id: 'matte', label: 'Matte Paper' },
];

export const ResultPage: React.FC<ResultPageProps> = ({
  printedImageUrl,
  frame,
  customize,
  snowEnabled,
  soundEnabled,
  musicEnabled,
  onToggleSnow,
  onToggleSound,
  onToggleMusic,
  onBackToCustomize,
  onGoHome,
}) => {
  const [sharing, setSharing] = useState(false);
  const [savedPrint, setSavedPrint] = useState<SavedPrint | null>(null);
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [finish, setFinish] = useState<PolishFinish>('glossy');
  const [copiedImg, setCopiedImg] = useState(false);

  const handleDownload = async () => {
    try {
      const res = await fetch(printedImageUrl);
      const blob = await res.blob();
      const fileName = `winter-photobooth-${frame.id}.png`;
      const isTouchOrIos =
        /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        window.matchMedia?.('(pointer: coarse)').matches;

      if (isTouchOrIos && typeof File !== 'undefined' && navigator.canShare) {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: "kle's photobooth" });
            return;
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') return;
          }
        }
      }

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch {
      const link = document.createElement('a');
      link.href = printedImageUrl;
      link.download = `winter-photobooth-${frame.id}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  };

  const handleCopyImage = async () => {
    try {
      const res = await fetch(printedImageUrl);
      const blob = await res.blob();
      if (navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedImg(true);
        window.setTimeout(() => setCopiedImg(false), 2200);
        return;
      }
      setShareMessage('Clipboard image copy is not supported in this browser — use Save image.');
    } catch {
      setShareMessage('Could not copy image to clipboard — use Save image instead.');
    }
  };

  const handleShare = async () => {
    setSharing(true);
    setShareMessage(null);
    try {
      const record =
        savedPrint ??
        (await savePrintToBackend({
          imageDataUrl: printedImageUrl,
          frameId: frame.id,
          paletteId: customize.paletteId,
          exportSize: customize.exportSize,
          caption: customize.caption,
        }));
      setSavedPrint(record);

      const shareUrl = `${window.location.origin}${record.sharePath}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl).catch(() => {});
      }
      setShareMessage('Share link ready & copied!');
    } catch (err) {
      setShareMessage(
        err instanceof Error ? err.message : 'Could not reach backend to save share link.'
      );
    } finally {
      setSharing(false);
    }
  };

  return (
    <PaperCanvas
      stepLabel="Step 4 of 4 · Ready"
      compactTop
      snowEnabled={snowEnabled}
      soundEnabled={soundEnabled}
      musicEnabled={musicEnabled}
      onToggleSnow={onToggleSnow}
      onToggleSound={onToggleSound}
      onToggleMusic={onToggleMusic}
      className="justify-center"
    >
      <div className="w-full max-w-2xl flex flex-col items-center gap-6 py-2">
        <div className="text-center">
          <h1 className="font-display font-extrabold text-[36px] sm:text-[50px] uppercase tracking-tight text-[#111a2e] leading-[1.06]">
            Print Ready
          </h1>
          <p className="font-serif italic text-lg text-prussian mt-0.5">
            Move cursor or drag across the frame for 3D glossy polish
          </p>
        </div>

        <TiltPolishCard
          imageDataUrl={printedImageUrl}
          alt="Your finished winter Y2K photobooth strip"
          finish={finish}
          className="my-1"
        />

        {/* Surface Finish Switcher */}
        <div className="ui-segment-tray inline-flex gap-1">
          {FINISH_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFinish(opt.id)}
              className={`px-4 py-1.5 text-[11px] ${
                finish === opt.id ? 'ui-segment-active' : 'ui-segment-idle'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {shareMessage && (
          <div className="studio-panel px-4 py-2 text-center flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-mono text-prussian">{shareMessage}</span>
            {savedPrint && (
              <a
                href={savedPrint.sharePath}
                className="font-mono underline text-cobalt hover:text-prussian"
              >
                Open {savedPrint.sharePath}
              </a>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleShare}
            disabled={sharing}
            className="btn-outline min-w-[128px] px-6 py-2.5 text-[12.5px]"
          >
            {sharing ? 'Saving...' : 'Share link'}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyImage()}
            className="btn-outline min-w-[128px] px-6 py-2.5 text-[12.5px]"
          >
            {copiedImg ? 'Copied ✓' : 'Copy PNG'}
          </button>

          <button
            type="button"
            onClick={() => void handleDownload()}
            className="btn-solid min-w-[154px] px-7 py-2.5 text-[12.5px]"
          >
            Save image
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToCustomize}
            className="btn-outline px-5 py-2 text-[11.5px]"
          >
            ← Back to edit
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="btn-outline px-5 py-2 text-[11.5px]"
          >
            Home
          </button>
        </div>
      </div>
    </PaperCanvas>
  );
};
