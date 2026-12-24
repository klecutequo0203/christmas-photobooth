import { useEffect, useMemo, useState } from 'react';
import { fetchFrames, fetchStickers } from './api/client';
import { FALLBACK_FRAMES, FALLBACK_STICKERS } from './api/fallbackCatalog';
import { exportCompositionToPngDataUrl } from './engine/renderer';
import { useUndoHistory } from './hooks/useUndoHistory';
import { useBackgroundMusic } from './hooks/useBackgroundMusic';
import {
  AppMode,
  AppStep,
  CustomizeState,
  DEFAULT_CUSTOMIZE,
  DecorationHistoryState,
  FrameTemplate,
  PhotoSlotData,
  StickerDef,
} from './types/photobooth';
import { HomePage } from './pages/HomePage';
import { FrameSelectPage } from './pages/FrameSelectPage';
import { CapturePage } from './pages/CapturePage';
import { CustomizePage } from './pages/CustomizePage';
import { PrintPage } from './pages/PrintPage';
import { ResultPage } from './pages/ResultPage';
import { SharedPrintPage } from './pages/SharedPrintPage';

export function App() {
  const shareMatch = useMemo(() => {
    const match = window.location.pathname.match(/^\/share\/([^/]+)\/?$/);
    return match ? match[1] : null;
  }, []);

  const [frames, setFrames] = useState<FrameTemplate[]>(FALLBACK_FRAMES);
  const [stickers, setStickers] = useState<StickerDef[]>(FALLBACK_STICKERS);
  const [step, setStep] = useState<AppStep>('home');
  const [mode, setMode] = useState<AppMode>('camera');
  const [selectedFrame, setSelectedFrame] = useState<FrameTemplate>(FALLBACK_FRAMES[1]);
  const [photos, setPhotos] = useState<PhotoSlotData[]>([]);
  const [customize, setCustomize] = useState<CustomizeState>(DEFAULT_CUSTOMIZE);
  const [printedImageUrl, setPrintedImageUrl] = useState<string>('');
  const [snowEnabled, setSnowEnabled] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const { audioRef, musicEnabled, toggleMusic } = useBackgroundMusic({
    src: '/bgm-christmas.mp3',
    defaultEnabled: true,
    volume: 0.45,
  });

  const decorHistory = useUndoHistory<DecorationHistoryState>({
    stickers: [],
    strokes: [],
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    void fetchFrames().then(({ frames: loaded }) => {
      setFrames(loaded);
      setSelectedFrame((prev) => loaded.find((f) => f.id === prev.id) ?? loaded[1] ?? loaded[0]);
    });
    void fetchStickers().then(({ stickers: loaded }) => {
      setStickers(loaded);
    });
  }, []);

  const ambientProps = {
    snowEnabled,
    soundEnabled,
    musicEnabled,
    onToggleSnow: () => setSnowEnabled((s) => !s),
    onToggleSound: () => setSoundEnabled((s) => !s),
    onToggleMusic: toggleMusic,
  };

  const handleSelectMode = (nextMode: AppMode) => {
    setMode(nextMode);
    setStep('frame');
  };

  const handleSelectFrame = (frame: FrameTemplate) => {
    setSelectedFrame(frame);
    setPhotos((prev) => prev.slice(0, frame.photoCount));
    setStep('capture');
  };

  const handlePrint = async (images: Map<string, HTMLImageElement>) => {
    const dataUrl = await exportCompositionToPngDataUrl({
      frame: selectedFrame,
      photos,
      images,
      customize,
      stickers: decorHistory.state.stickers,
      stickerCatalog: stickers,
      strokes: decorHistory.state.strokes,
      selectedStickerUid: null,
      useExportSize: true,
    });
    setPrintedImageUrl(dataUrl);
    setStep('print');
  };

  const handleGoHome = () => {
    setStep('home');
    setPhotos([]);
    decorHistory.reset({ stickers: [], strokes: [] });
    setPrintedImageUrl('');
  };

  const renderPage = () => {
    switch (step) {
      case 'home':
        return <HomePage {...ambientProps} onSelectMode={handleSelectMode} />;

      case 'frame':
        return (
          <FrameSelectPage
            {...ambientProps}
            mode={mode}
            frames={frames}
            selectedFrameId={selectedFrame.id}
            onSelectFrame={handleSelectFrame}
            onBack={() => setStep('home')}
          />
        );

      case 'capture':
        return (
          <CapturePage
            {...ambientProps}
            mode={mode}
            frame={selectedFrame}
            photos={photos}
            onChangePhotos={setPhotos}
            onSwitchMode={setMode}
            onBack={() => setStep('frame')}
            onNext={() => setStep('customize')}
          />
        );

      case 'customize':
        return (
          <CustomizePage
            {...ambientProps}
            frame={selectedFrame}
            photos={photos}
            customize={customize}
            decor={decorHistory.state}
            canUndo={decorHistory.canUndo}
            stickerCatalog={stickers}
            onChangeCustomize={(patch) => setCustomize((prev) => ({ ...prev, ...patch }))}
            onPushDecor={decorHistory.pushState}
            onReplaceDecor={decorHistory.replacePresent}
            onUndoDecor={decorHistory.undo}
            onResetDecor={decorHistory.reset}
            onBackToPhotos={() => setStep('capture')}
            onPrint={(images) => void handlePrint(images)}
          />
        );

      case 'print':
        return (
          <PrintPage
            {...ambientProps}
            printedImageUrl={printedImageUrl}
            onComplete={() => setStep('result')}
          />
        );

      case 'result':
        return (
          <ResultPage
            {...ambientProps}
            printedImageUrl={printedImageUrl}
            frame={selectedFrame}
            customize={customize}
            onBackToCustomize={() => setStep('customize')}
            onGoHome={handleGoHome}
          />
        );
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src="/bgm-christmas.mp3"
        loop
        preload="auto"
        aria-hidden="true"
        className="hidden"
      />
      {shareMatch ? <SharedPrintPage printId={shareMatch} /> : renderPage()}
    </>
  );
}

export default App;
