import React, { useEffect, useState } from 'react';
import {
  BrushStroke,
  CustomizeState,
  DEFAULT_CUSTOMIZE,
  DecorationHistoryState,
  FrameTemplate,
  PhotoSlotData,
  PlacedSticker,
  StickerDef,
} from '../types/photobooth';
import { PaperCanvas } from '../components/PaperCanvas';
import { CustomizeCanvas } from '../components/CustomizeCanvas';
import { CustomizePanel } from '../components/CustomizePanel';
import { Y2K_SPARKLE_STAR_URLS, preloadStickers } from '../engine/stickerPaths';

interface CustomizePageProps {
  frame: FrameTemplate;
  photos: PhotoSlotData[];
  customize: CustomizeState;
  decor: DecorationHistoryState;
  canUndo: boolean;
  stickerCatalog: StickerDef[];
  snowEnabled: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSnow: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onChangeCustomize: (patch: Partial<CustomizeState>) => void;
  onPushDecor: (next: DecorationHistoryState | ((prev: DecorationHistoryState) => DecorationHistoryState)) => void;
  onReplaceDecor: (next: DecorationHistoryState | ((prev: DecorationHistoryState) => DecorationHistoryState)) => void;
  onUndoDecor: () => void;
  onResetDecor: (value: DecorationHistoryState) => void;
  onBackToPhotos: () => void;
  onPrint: (images: Map<string, HTMLImageElement>) => void;
}

export const CustomizePage: React.FC<CustomizePageProps> = ({
  frame,
  photos,
  customize,
  decor,
  canUndo,
  stickerCatalog,
  snowEnabled,
  soundEnabled,
  musicEnabled,
  onToggleSnow,
  onToggleSound,
  onToggleMusic,
  onChangeCustomize,
  onPushDecor,
  onReplaceDecor,
  onUndoDecor,
  onResetDecor,
  onBackToPhotos,
  onPrint,
}) => {
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(() => new Map());
  const [selectedStickerUid, setSelectedStickerUid] = useState<string | null>(null);
  const preDragSnapshotRef = React.useRef<DecorationHistoryState | null>(null);

  // Preload pure-white Y2K sparkle stars so brush & Snow+ render immediately
  useEffect(() => {
    void preloadStickers([...Y2K_SPARKLE_STAR_URLS]);
  }, []);

  // Preload HTMLImageElement map once photos change
  useEffect(() => {
    let cancelled = false;
    const loaded = new Map<string, HTMLImageElement>();
    const promises = photos.map(
      (photo) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            loaded.set(photo.id, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = photo.dataUrl;
        })
    );

    void Promise.all(promises).then(() => {
      if (!cancelled) {
        setImages(loaded);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [photos]);

  const handleAddSticker = (stickerId: string) => {
    onChangeCustomize({ brushMode: 'off' });
    const placed: PlacedSticker = {
      uid: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      stickerId,
      x: 0.24 + Math.random() * 0.52,
      y: 0.16 + Math.random() * 0.6,
      scale: 0.26,
      rotation: (Math.random() - 0.5) * 0.24,
    };
    onPushDecor((prev) => ({
      ...prev,
      stickers: [...prev.stickers, placed],
    }));
    setSelectedStickerUid(placed.uid);
  };

  const handleLetItSnow = () => {
    const snowStroke: BrushStroke = {
      id: `letitsnow-${Date.now()}`,
      mode: 'snow',
      size: 24,
      points: Array.from({ length: 30 }).map(() => ({
        x: 0.03 + Math.random() * 0.94,
        y: 0.03 + Math.random() * 0.89,
        seed: Math.random(),
        sizeJitter: Math.random(),
      })),
    };

    const sparkleStroke: BrushStroke = {
      id: `y2kstars-${Date.now()}`,
      mode: 'sparkles',
      size: 24,
      points: Array.from({ length: 14 }).map((_, i) => ({
        x: 0.06 + Math.random() * 0.88,
        y: 0.05 + Math.random() * 0.83,
        seed: (i / 14 + Math.random() * 0.05) % 1,
        sizeJitter: Math.random(),
      })),
    };

    onPushDecor((prev) => ({
      ...prev,
      strokes: [...prev.strokes, snowStroke, sparkleStroke],
    }));
  };

  const handleUpdateStickerLive = (uid: string, patch: Partial<PlacedSticker>) => {
    if (!preDragSnapshotRef.current) {
      preDragSnapshotRef.current = decor;
    }
    onReplaceDecor((prev) => ({
      ...prev,
      stickers: prev.stickers.map((st) => (st.uid === uid ? { ...st, ...patch } : st)),
    }));
  };

  const handleCommitStickerChange = () => {
    if (preDragSnapshotRef.current) {
      const current = decor;
      preDragSnapshotRef.current = null;
      onPushDecor(current);
    }
  };

  const handleDeleteSelected = () => {
    if (!selectedStickerUid) return;
    onPushDecor((prev) => ({
      ...prev,
      stickers: prev.stickers.filter((s) => s.uid !== selectedStickerUid),
    }));
    setSelectedStickerUid(null);
  };

  const handleResetAll = () => {
    onChangeCustomize(DEFAULT_CUSTOMIZE);
    onResetDecor({ stickers: [], strokes: [] });
    setSelectedStickerUid(null);
  };

  return (
    <PaperCanvas
      stepLabel="Step 3 of 4"
      compactTop
      snowEnabled={snowEnabled}
      soundEnabled={soundEnabled}
      musicEnabled={musicEnabled}
      onToggleSnow={onToggleSnow}
      onToggleSound={onToggleSound}
      onToggleMusic={onToggleMusic}
      className="max-w-7xl"
    >
      <div className="w-full grid grid-cols-1 lg:grid-cols-[1fr_410px] gap-6 lg:gap-10 items-start">
        <div className="flex items-center justify-center w-full py-2">
          <CustomizeCanvas
            frame={frame}
            photos={photos}
            images={images}
            customize={customize}
            stickers={decor.stickers}
            stickerCatalog={stickerCatalog}
            strokes={decor.strokes}
            selectedStickerUid={selectedStickerUid}
            onSelectSticker={setSelectedStickerUid}
            onUpdateStickerLive={handleUpdateStickerLive}
            onCommitStickerChange={handleCommitStickerChange}
            onAddStroke={(stroke) =>
              onPushDecor((prev) => ({ ...prev, strokes: [...prev.strokes, stroke] }))
            }
            onDeleteSelectedSticker={handleDeleteSelected}
          />
        </div>

        <div className="flex justify-center lg:justify-end w-full">
          <CustomizePanel
            customize={customize}
            stickers={stickerCatalog}
            previewPhotoUrl={photos[0]?.dataUrl}
            canUndo={canUndo}
            onChange={onChangeCustomize}
            onLetItSnow={handleLetItSnow}
            onClearDecorations={() => {
              onPushDecor({ stickers: [], strokes: [] });
              setSelectedStickerUid(null);
            }}
            onUndo={onUndoDecor}
            onResetAll={handleResetAll}
            onAddSticker={handleAddSticker}
            onBackToPhotos={onBackToPhotos}
            onPrint={() => onPrint(images)}
          />
        </div>
      </div>
    </PaperCanvas>
  );
};
