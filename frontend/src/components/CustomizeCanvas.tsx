import React, { useEffect, useRef, useState } from 'react';
import {
  BrushPoint,
  BrushStroke,
  CustomizeState,
  FrameTemplate,
  PhotoSlotData,
  PlacedSticker,
  StickerDef,
} from '../types/photobooth';
import { renderFrameToCanvas } from '../engine/renderer';
import { subscribeStickerLoads } from '../engine/stickerPaths';

interface CustomizeCanvasProps {
  frame: FrameTemplate;
  photos: PhotoSlotData[];
  images: Map<string, HTMLImageElement>;
  customize: CustomizeState;
  stickers: PlacedSticker[];
  stickerCatalog: StickerDef[];
  strokes: BrushStroke[];
  selectedStickerUid: string | null;
  onSelectSticker: (uid: string | null) => void;
  onUpdateStickerLive: (uid: string, patch: Partial<PlacedSticker>) => void;
  onCommitStickerChange: () => void;
  onAddStroke: (stroke: BrushStroke) => void;
  onDeleteSelectedSticker: () => void;
}

type DragState =
  | { kind: 'move'; uid: string; startX: number; startY: number; origX: number; origY: number }
  | { kind: 'resize'; uid: string; centerPxX: number; centerPxY: number; startDist: number; origScale: number };

export const CustomizeCanvas: React.FC<CustomizeCanvasProps> = ({
  frame,
  photos,
  images,
  customize,
  stickers,
  stickerCatalog,
  strokes,
  selectedStickerUid,
  onSelectSticker,
  onUpdateStickerLive,
  onCommitStickerChange,
  onAddStroke,
  onDeleteSelectedSticker,
}) => {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [liveStroke, setLiveStroke] = useState<BrushStroke | null>(null);
  const [comparingOriginal, setComparingOriginal] = useState(false);
  const [stickerLoadTick, setStickerLoadTick] = useState(0);
  const dragRef = useRef<DragState | null>(null);
  const lastBrushPtRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const refineTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeStickerLoads(() => setStickerLoadTick((n) => n + 1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (isTyping || !selectedStickerUid) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onDeleteSelectedSticker();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStickerUid, onDeleteSelectedSticker]);

  useEffect(() => {
    const renderAtScale = (scale: number) => {
      const canvas = displayCanvasRef.current;
      if (!canvas) return;
      const allStrokes = liveStroke ? [...strokes, liveStroke] : strokes;
      const effectiveCustomize: CustomizeState = comparingOriginal
        ? {
            ...customize,
            frameStyle: 'cyanotype',
            colorDensity: 0,
            exposure: 0,
            contrast: 0,
            paper: 0,
            frost: 0,
            glow: 0,
            frameColorMode: 'white',
            borderStyle: 'straight',
          }
        : customize;

      const rendered = renderFrameToCanvas(frame, {
        photos,
        images,
        customize: effectiveCustomize,
        stickers: comparingOriginal ? [] : stickers,
        stickerCatalog,
        strokes: comparingOriginal ? [] : allStrokes,
        selectedStickerUid: comparingOriginal ? null : selectedStickerUid,
        useExportSize: false,
        previewScale: scale,
      });

      canvas.width = rendered.width;
      canvas.height = rendered.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(rendered, 0, 0);
    };

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    if (refineTimerRef.current !== null) window.clearTimeout(refineTimerRef.current);

    rafRef.current = requestAnimationFrame(() => {
      renderAtScale(0.58);
      refineTimerRef.current = window.setTimeout(() => {
        renderAtScale(1);
      }, 130);
    });

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (refineTimerRef.current !== null) window.clearTimeout(refineTimerRef.current);
    };
  }, [
    frame,
    photos,
    images,
    customize,
    stickers,
    stickerCatalog,
    strokes,
    liveStroke,
    selectedStickerUid,
    comparingOriginal,
    stickerLoadTick,
  ]);

  const toNormalized = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
      pxX: ((e.clientX - rect.left) / Math.max(1, rect.width)) * frame.width,
      pxY: ((e.clientY - rect.top) / Math.max(1, rect.height)) * frame.height,
    };
  };

  const makeBrushPoints = (nx: number, ny: number, mode: 'snow' | 'sparkles'): BrushPoint[] => {
    const count = mode === 'snow' ? 3 : 1;
    const pts: BrushPoint[] = [];
    for (let i = 0; i < count; i++) {
      const spread = mode === 'snow' ? 0.032 : 0.02;
      pts.push({
        x: Math.max(0.01, Math.min(0.99, nx + (Math.random() - 0.5) * spread)),
        y: Math.max(0.01, Math.min(0.99, ny + (Math.random() - 0.5) * spread)),
        seed: Math.random(),
        sizeJitter: Math.random(),
      });
    }
    return pts;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore transient capture errors on iOS Safari touch pointers
    }
    const { nx, ny, pxX, pxY } = toNormalized(e);

    if (customize.brushMode !== 'off') {
      onSelectSticker(null);
      const stroke: BrushStroke = {
        id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: customize.brushMode,
        size: customize.brushSize,
        points: makeBrushPoints(nx, ny, customize.brushMode),
      };
      setLiveStroke(stroke);
      lastBrushPtRef.current = { x: nx, y: ny };
      return;
    }

    if (selectedStickerUid) {
      const selected = stickers.find((s) => s.uid === selectedStickerUid);
      const def = stickerCatalog.find((d) => d.id === selected?.stickerId);
      if (selected) {
        const cx = selected.x * frame.width;
        const cy = selected.y * frame.height;
        const targetMax = selected.scale * frame.width;
        const ratio = def?.aspectRatio || 1;
        const hw = (ratio >= 1 ? targetMax : targetMax * ratio) / 2 + 6;
        const hh = (ratio >= 1 ? targetMax / ratio : targetMax) / 2 + 6;
        const cos = Math.cos(selected.rotation);
        const sin = Math.sin(selected.rotation);
        const hx = cx + hw * cos - hh * sin;
        const hy = cy + hw * sin + hh * cos;
        if (Math.hypot(pxX - hx, pxY - hy) < 34) {
          dragRef.current = {
            kind: 'resize',
            uid: selected.uid,
            centerPxX: cx,
            centerPxY: cy,
            startDist: Math.max(12, Math.hypot(pxX - cx, pxY - cy)),
            origScale: selected.scale,
          };
          return;
        }
      }
    }

    for (let i = stickers.length - 1; i >= 0; i--) {
      const st = stickers[i];
      const cx = st.x * frame.width;
      const cy = st.y * frame.height;
      const radius = Math.max(32, (st.scale * frame.width) / 2 + 12);
      if (Math.hypot(pxX - cx, pxY - cy) <= radius) {
        onSelectSticker(st.uid);
        dragRef.current = {
          kind: 'move',
          uid: st.uid,
          startX: nx,
          startY: ny,
          origX: st.x,
          origY: st.y,
        };
        return;
      }
    }

    onSelectSticker(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { nx, ny, pxX, pxY } = toNormalized(e);
    if (liveStroke && customize.brushMode !== 'off') {
      const last = lastBrushPtRef.current;
      const minDist = customize.brushMode === 'sparkles' ? 0.032 : 0.013;
      if (!last || Math.hypot(nx - last.x, ny - last.y) >= minDist) {
        lastBrushPtRef.current = { x: nx, y: ny };
        setLiveStroke((prev) =>
          prev ? { ...prev, points: [...prev.points, ...makeBrushPoints(nx, ny, prev.mode)] } : null
        );
      }
      return;
    }

    const drag = dragRef.current;
    if (!drag) return;
    if (drag.kind === 'move') {
      onUpdateStickerLive(drag.uid, {
        x: Math.max(0.03, Math.min(0.97, drag.origX + (nx - drag.startX))),
        y: Math.max(0.03, Math.min(0.97, drag.origY + (ny - drag.startY))),
      });
    } else if (drag.kind === 'resize') {
      const dist = Math.max(12, Math.hypot(pxX - drag.centerPxX, pxY - drag.centerPxY));
      const nextScale = Math.max(0.08, Math.min(0.65, drag.origScale * (dist / drag.startDist)));
      onUpdateStickerLive(drag.uid, { scale: nextScale });
    }
  };

  const handlePointerUp = () => {
    if (liveStroke) {
      onAddStroke(liveStroke);
      setLiveStroke(null);
      lastBrushPtRef.current = null;
      return;
    }
    if (dragRef.current) {
      dragRef.current = null;
      onCommitStickerChange();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full gap-3">
      <div className="relative flex items-center justify-center max-h-[76vh]">
        <canvas
          ref={displayCanvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            maxHeight: '72vh',
            maxWidth: '100%',
            width: 'auto',
            height: 'auto',
            aspectRatio: `${frame.width} / ${frame.height}`,
            touchAction: 'none',
            cursor: customize.brushMode !== 'off' ? 'crosshair' : 'grab',
          }}
          className="block drop-shadow-[0_22px_40px_rgba(12,35,84,0.26)] select-none"
          aria-label="Photobooth frame preview canvas"
        />

        {comparingOriginal && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-[#0b2f78] px-3 py-1 mono-label text-[9.5px] text-white border border-white/50">
            RAW // ORIGINAL
          </div>
        )}
      </div>

      {selectedStickerUid && (
        <div className="y2k-window flex items-center gap-2 px-3 py-1.5">
          <button
            type="button"
            onClick={() => {
              const st = stickers.find((s) => s.uid === selectedStickerUid);
              if (st) {
                onUpdateStickerLive(st.uid, { rotation: st.rotation - Math.PI / 12 });
                onCommitStickerChange();
              }
            }}
            className="mono-label text-[10px] text-ink px-2 py-0.5 hover:text-prussian"
          >
            ↺ -15°
          </button>
          <span className="h-3 w-px bg-[#b8c4db]" />
          <button
            type="button"
            onClick={() => {
              const st = stickers.find((s) => s.uid === selectedStickerUid);
              if (st) {
                onUpdateStickerLive(st.uid, { rotation: st.rotation + Math.PI / 12 });
                onCommitStickerChange();
              }
            }}
            className="mono-label text-[10px] text-ink px-2 py-0.5 hover:text-prussian"
          >
            ↻ +15°
          </button>
          <span className="h-3 w-px bg-[#b8c4db]" />
          <button
            type="button"
            onClick={onDeleteSelectedSticker}
            className="mono-label text-[10px] px-2 py-0.5 text-red-700 hover:text-red-900"
          >
            DELETE
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <p className="mono-label text-[9.5px] text-ink-muted">
          {customize.brushMode !== 'off'
            ? `DRAG TO BRUSH ${customize.brushMode.toUpperCase()} · CTRL+Z UNDO`
            : 'CLICK STICKER TO MOVE · CORNER DOT RESIZES · CTRL+Z'}
        </p>

        <button
          type="button"
          onPointerDown={() => setComparingOriginal(true)}
          onPointerUp={() => setComparingOriginal(false)}
          onPointerLeave={() => setComparingOriginal(false)}
          onPointerCancel={() => setComparingOriginal(false)}
          className="y2k-btn-chrome px-3 py-1 mono-label text-[9.5px] text-ink select-none"
        >
          HOLD TO COMPARE
        </button>
      </div>
    </div>
  );
};
