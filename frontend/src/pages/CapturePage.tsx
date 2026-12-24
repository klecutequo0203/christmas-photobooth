import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppMode, FrameTemplate, PhotoSlotData } from '../types/photobooth';
import { PaperCanvas } from '../components/PaperCanvas';
import { CountdownOverlay } from '../components/CountdownOverlay';
import { SmoothSlider } from '../components/SmoothSlider';
import { useCamera } from '../hooks/useCamera';
import { useFaceAr } from '../hooks/useFaceAr';
import { FACE_AR_FILTERS, FaceArFilterId } from '../engine/faceArRenderer';
import {
  BEAUTY_PRESETS,
  BeautyLevels,
  BeautyPresetId,
  getBeautyPreset,
} from '../engine/beautyMakeup';
import {
  CAMERA_FX_PROFILES,
  CameraFxId,
  buildLiveVideoFilter,
  getCameraFxProfile,
} from '../engine/cameraFx';
import { generateSampleWinterPhotos } from '../utils/samplePhotos';
import { playCountdownTick, playShutterClick } from '../utils/soundFx';

interface CapturePageProps {
  mode: AppMode;
  frame: FrameTemplate;
  photos: PhotoSlotData[];
  snowEnabled: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSnow: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onChangePhotos: (photos: PhotoSlotData[]) => void;
  onSwitchMode: (mode: AppMode) => void;
  onBack: () => void;
  onNext: () => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const maxDim = 1600;
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h || Math.max(w, h) <= maxDim) {
          resolve(rawUrl);
          return;
        }
        const scale = maxDim / Math.max(w, h);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const resized = canvas.toDataURL('image/jpeg', 0.92);
        canvas.width = 0;
        canvas.height = 0;
        resolve(resized);
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

export const CapturePage: React.FC<CapturePageProps> = ({
  mode,
  frame,
  photos,
  snowEnabled,
  soundEnabled,
  musicEnabled,
  onToggleSnow,
  onToggleSound,
  onToggleMusic,
  onChangePhotos,
  onSwitchMode,
  onBack,
  onNext,
}) => {
  const camera = useCamera(mode === 'camera');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(3);
  const [flashing, setFlashing] = useState(false);
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);
  const [bluePreview, setBluePreview] = useState(false);
  const [cameraFx, setCameraFx] = useState<CameraFxId>('canon-slr');
  const [beautyPreset, setBeautyPreset] = useState<BeautyPresetId>('sweet-blush');
  const [beautyLevels, setBeautyLevels] = useState<BeautyLevels>(() => ({
    ...getBeautyPreset('sweet-blush').levels,
  }));
  const [showBeautySliders, setShowBeautySliders] = useState(false);
  const [arFilter, setArFilter] = useState<FaceArFilterId>('none');
  const [exposureEv, setExposureEv] = useState<number>(0);
  const [autoRunning, setAutoRunning] = useState(false);

  const faceAr = useFaceAr({
    videoRef: camera.videoRef,
    active: mode === 'camera' && camera.isReady && !camera.error,
    filterId: arFilter,
    beautyPreset,
    beautyLevels,
  });

  const handleSelectBeautyPreset = (id: BeautyPresetId) => {
    setBeautyPreset(id);
    setBeautyLevels({ ...getBeautyPreset(id).levels });
  };
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const singleFileRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const photosRef = useRef<PhotoSlotData[]>(photos);
  const autoCancelRef = useRef(false);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  const slotCount = frame.photoCount;
  const filledCount = photos.filter((p) => Boolean(p?.dataUrl)).length;
  const isComplete = filledCount === slotCount;

  const cancelTimers = useCallback(() => {
    autoCancelRef.current = true;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCountdown(null);
    setAutoRunning(false);
  }, []);

  useEffect(() => {
    return cancelTimers;
  }, [mode, cancelTimers]);

  const triggerShutter = useCallback(
    (explicitIndex?: number) => {
      const shot = camera.captureFrame({
        fxId: cameraFx,
        exposureEv,
        arFilter,
        beautyPreset,
        beautyLevels,
        arFaces: faceAr.getLatestFaces(),
      });
      if (!shot) return;

      playShutterClick(soundEnabled);
      setFlashing(true);
      window.setTimeout(() => setFlashing(false), 320);

      const newSlot: PhotoSlotData = {
        id: `cam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl: shot,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
      };

      const next = [...photosRef.current];
      const targetIdx =
        typeof explicitIndex === 'number'
          ? explicitIndex
          : retakeIndex !== null
          ? retakeIndex
          : Array.from({ length: slotCount }).findIndex((_, i) => !next[i]?.dataUrl);

      const finalIdx = targetIdx >= 0 ? targetIdx : slotCount - 1;
      next[finalIdx] = newSlot;
      setSelectedSlot(finalIdx);

      if (retakeIndex !== null) setRetakeIndex(null);
      const sliced = next.slice(0, slotCount);
      photosRef.current = sliced;
      onChangePhotos(sliced);
    },
    [camera, cameraFx, exposureEv, arFilter, beautyPreset, beautyLevels, faceAr, onChangePhotos, retakeIndex, slotCount, soundEnabled]
  );

  const startCountdownShot = useCallback(() => {
    if (!camera.isReady || countdown !== null || autoRunning) return;
    if (countdownSeconds === 0) {
      triggerShutter();
      return;
    }
    let current = countdownSeconds;
    setCountdown(current);
    playCountdownTick(soundEnabled);

    const tick = () => {
      current -= 1;
      if (current > 0) {
        setCountdown(current);
        playCountdownTick(soundEnabled);
        timerRef.current = window.setTimeout(tick, 900);
      } else {
        setCountdown(null);
        triggerShutter();
      }
    };
    timerRef.current = window.setTimeout(tick, 900);
  }, [autoRunning, camera.isReady, countdown, countdownSeconds, soundEnabled, triggerShutter]);

  // Spacebar shortcut for instant hands-free camera shutter
  useEffect(() => {
    if (mode !== 'camera') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (isTyping || e.code !== 'Space') return;
      e.preventDefault();
      startCountdownShot();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, startCountdownShot]);

  const startAutoSession = useCallback(() => {
    if (!camera.isReady || autoRunning || countdown !== null) return;
    autoCancelRef.current = false;
    setAutoRunning(true);

    // Shoot remaining empty slots first; if all are full, reshoot the whole frame cleanly
    const empties = Array.from({ length: slotCount })
      .map((_, i) => i)
      .filter((i) => !photosRef.current[i]?.dataUrl);
    const queue = empties.length > 0 ? empties : Array.from({ length: slotCount }).map((_, i) => i);
    let qIdx = 0;

    const runOne = () => {
      if (autoCancelRef.current || qIdx >= queue.length) {
        setAutoRunning(false);
        setCountdown(null);
        return;
      }
      const targetSlot = queue[qIdx];
      let current = Math.max(2, countdownSeconds || 3);
      setCountdown(current);
      playCountdownTick(soundEnabled);

      const tick = () => {
        if (autoCancelRef.current) {
          setAutoRunning(false);
          setCountdown(null);
          return;
        }
        current -= 1;
        if (current > 0) {
          setCountdown(current);
          playCountdownTick(soundEnabled);
          timerRef.current = window.setTimeout(tick, 850);
        } else {
          setCountdown(null);
          triggerShutter(targetSlot);
          qIdx += 1;
          timerRef.current = window.setTimeout(runOne, 720);
        }
      };
      timerRef.current = window.setTimeout(tick, 850);
    };

    runOne();
  }, [autoRunning, camera.isReady, countdown, countdownSeconds, slotCount, soundEnabled, triggerShutter]);

  const handleUploadFiles = async (fileList: FileList | null, targetIndex?: number) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;

    const urls = await Promise.all(files.map(readFileAsDataUrl));
    const next = [...photos];

    if (typeof targetIndex === 'number') {
      next[targetIndex] = {
        id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl: urls[0],
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
      };
      onChangePhotos(next.slice(0, slotCount));
      setSelectedSlot(targetIndex);
      return;
    }

    let urlIdx = 0;
    for (let i = 0; i < slotCount && urlIdx < urls.length; i++) {
      if (!next[i]) {
        next[i] = {
          id: `up-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          dataUrl: urls[urlIdx++],
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
        };
      }
    }
    for (let i = 0; i < slotCount && urlIdx < urls.length; i++) {
      next[i] = {
        id: `up-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
        dataUrl: urls[urlIdx++],
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
      };
    }
    onChangePhotos(next.slice(0, slotCount));
  };

  const handleLoadSamples = () => {
    const samples = generateSampleWinterPhotos(slotCount);
    onChangePhotos(samples);
    setSelectedSlot(0);
  };

  const swapSlots = (i: number, j: number) => {
    if (j < 0 || j >= slotCount) return;
    const next = [...photos];
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
    onChangePhotos(next);
    setSelectedSlot(j);
  };

  const clearSlot = (idx: number) => {
    const next = [...photos];
    delete next[idx];
    onChangePhotos(next);
    setRetakeIndex(null);
  };

  const updateSelectedPhoto = (patch: Partial<PhotoSlotData>) => {
    const target = photos[selectedSlot];
    if (!target) return;
    const next = [...photos];
    next[selectedSlot] = { ...target, ...patch };
    onChangePhotos(next);
  };

  const activeSlotPhoto = photos[selectedSlot];
  const activeFx = getCameraFxProfile(cameraFx);
  const evText =
    exposureEv === 0 ? '' : ` · ${exposureEv > 0 ? '+' : ''}${(exposureEv / 10).toFixed(1)} EV`;

  return (
    <PaperCanvas
      stepLabel="STEP 02 / 04"
      compactTop
      snowEnabled={snowEnabled}
      soundEnabled={soundEnabled}
      musicEnabled={musicEnabled}
      onToggleSnow={onToggleSnow}
      onToggleSound={onToggleSound}
      onToggleMusic={onToggleMusic}
    >
      <div className="w-full max-w-4xl flex flex-col items-center gap-6">
        <div className="text-center">
          <span className="mono-label text-[10px] text-prussian">
            {frame.name} // {filledCount} OF {slotCount} READY
          </span>
          <h1 className="font-display font-extrabold text-[34px] sm:text-[46px] uppercase tracking-tight text-[#111a2e] leading-[1.06] mt-1">
            {mode === 'camera' ? 'Take Pictures' : 'Upload Photos'}
          </h1>
        </div>

        {mode === 'camera' ? (
          <div className="w-full flex flex-col items-center gap-5">
            {/* Tilted white-bordered Polaroid viewfinder — <video> stays ALWAYS mounted for reliable retries */}
            <div className="relative bg-[#fcfbf8] p-3.5 sm:p-4 pb-8 sm:pb-9 polaroid-shadow -rotate-[1.2deg] border border-[#0b2f78]/20 w-full max-w-[468px]">
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#d8e1ef]">
                <video
                  ref={camera.videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover transition-[filter,opacity] duration-200 ${
                    camera.mirrored ? '-scale-x-100' : ''
                  } ${camera.isReady && !camera.error ? 'opacity-100' : 'opacity-0'}`}
                  style={{
                    filter: buildLiveVideoFilter(cameraFx, exposureEv, bluePreview),
                  }}
                />

                {/* Subtle Optical Lens / Flash Preview Overlay */}
                {!bluePreview && activeFx.overlayCss && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{ background: activeFx.overlayCss }}
                    aria-hidden="true"
                  />
                )}

                {/* Real-time AR Face-Tracking Filter Overlay */}
                <canvas
                  ref={faceAr.overlayCanvasRef}
                  className={`pointer-events-none absolute inset-0 w-full h-full object-cover z-[5] ${
                    camera.mirrored ? '-scale-x-100' : ''
                  }`}
                  aria-hidden="true"
                />

                {/* Live Beauty & AR Face Tracking Status Chip */}
                {(beautyPreset !== 'none' || arFilter !== 'none') && camera.isReady && !camera.error && (
                  <div className="pointer-events-none absolute top-2.5 left-2.5 bg-[#0d162a]/60 backdrop-blur-sm text-white/95 font-mono text-[8.5px] tracking-[0.1em] px-2 py-0.5 rounded-full z-10">
                    {faceAr.status === 'loading'
                      ? 'LOADING BEAUTY...'
                      : faceAr.status === 'tracking'
                      ? beautyPreset !== 'none'
                        ? 'BEAUTY · ON'
                        : 'AR · FACE LOCKED'
                      : faceAr.status === 'error'
                      ? 'BEAUTY UNAVAILABLE'
                      : 'LOOK AT CAMERA'}
                  </div>
                )}

                {/* Viewfinder Camera Badge HUD */}
                {camera.isReady && !camera.error && (
                  <div className="pointer-events-none absolute top-2.5 right-2.5 bg-[#0d162a]/60 backdrop-blur-sm text-white/95 font-mono text-[9px] tracking-[0.12em] px-2 py-0.5 rounded-full z-10">
                    {bluePreview ? 'BLUE PREVIEW' : `${activeFx.badge}${evText}`}
                  </div>
                )}

                {/* Loading Overlay */}
                {camera.isLoading && !camera.error && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-3 bg-[#e6edf8]">
                    <span className="mono-label text-prussian animate-defrost-pulse">
                      STARTING CAMERA...
                    </span>
                  </div>
                )}

                {/* Actionable Error Overlay with Retry */}
                {camera.error && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-4 bg-[#f4f7fc]">
                    <p className="font-serif italic text-lg text-[#1e2634] leading-snug">
                      {camera.error}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void camera.startCamera()}
                        className="btn-solid px-4 py-2 text-[10px]"
                      >
                        RETRY CAMERA
                      </button>
                      <button
                        type="button"
                        onClick={() => onSwitchMode('upload')}
                        className="btn-outline px-4 py-2 text-[10px]"
                      >
                        UPLOAD PHOTOS
                      </button>
                    </div>
                  </div>
                )}

                {/* Retake Badge */}
                {retakeIndex !== null && camera.isReady && (
                  <div className="absolute top-2.5 left-2.5 bg-prussian text-white px-2.5 py-1 mono-label text-[9px] z-10">
                    RETAKING #{retakeIndex + 1}
                  </div>
                )}

                <CountdownOverlay value={countdown} flashing={flashing} />
              </div>

              <div className="mt-3 flex items-center justify-between px-1 gap-2">
                <span className="mono-label text-[9.5px] text-ink-muted">
                  {retakeIndex !== null
                    ? `RETAKING #${retakeIndex + 1}`
                    : isComplete
                    ? 'ALL SHOTS READY'
                    : `SHOT ${Math.min(slotCount, filledCount + 1)} OF ${slotCount}`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBluePreview((b) => !b)}
                    className={`px-2 py-0.5 text-[9px] ${
                      bluePreview ? 'btn-solid' : 'btn-outline'
                    }`}
                  >
                    {bluePreview ? 'Blue On' : 'Blue View'}
                  </button>
                  <button
                    type="button"
                    onClick={() => camera.setMirrored((m) => !m)}
                    className={`px-2 py-0.5 text-[9px] ${
                      camera.mirrored ? 'btn-solid' : 'btn-outline'
                    }`}
                  >
                    {camera.mirrored ? 'Mirror' : 'Normal'}
                  </button>
                </div>
              </div>
            </div>

            {/* Frosted Camera FX & AR Deck (swipeable IG Story circles + face tracking) */}
            <div className="studio-panel w-full max-w-[520px] px-4 py-3 space-y-3 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <span className="mono-label text-[9.5px] text-ink-muted">Camera &amp; IG Filters</span>
                <span className="font-sans text-[10.5px] text-[#3f5070] truncate">
                  {activeFx.subtitle}
                </span>
              </div>

              {/* Swipeable Instagram Story Filter Circles */}
              <div className="flex gap-2.5 overflow-x-auto max-w-full pb-1 thin-scroll -mx-1 px-1">
                {CAMERA_FX_PROFILES.map((profile) => {
                  const isActive = cameraFx === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => setCameraFx(profile.id)}
                      className="flex flex-col items-center gap-1 shrink-0 group focus:outline-none"
                    >
                      <span
                        className={`w-11 h-11 rounded-full p-[2px] transition-transform ${
                          isActive
                            ? 'bg-gradient-to-tr from-[#0f3a9a] via-[#4781f0] to-[#98c1ff] scale-105 shadow-[0_3px_10px_rgba(15,58,154,0.3)]'
                            : 'bg-[#d4dfef] group-hover:scale-105'
                        }`}
                      >
                        <span
                          className="block w-full h-full rounded-full border-[1.5px] border-white"
                          style={{ background: profile.swatch }}
                        />
                      </span>
                      <span
                        className={`font-sans text-[9.5px] whitespace-nowrap ${
                          isActive ? 'font-semibold text-[#0f3a9a]' : 'text-ink-muted'
                        }`}
                      >
                        {profile.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 1-Tap Live Beauty & Makeup Filter (Clean Skin · Blush · Lip Tint) */}
              <div className="space-y-2 border-t border-[#122e66]/10 pt-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="mono-label text-[9px] text-ink-muted whitespace-nowrap">
                      Beauty Makeup
                    </span>
                    <span className="font-sans text-[10px] text-[#586886] truncate hidden sm:inline">
                      {getBeautyPreset(beautyPreset).subtitle}
                    </span>
                  </div>
                  {beautyPreset !== 'none' && (
                    <button
                      type="button"
                      onClick={() => setShowBeautySliders((s) => !s)}
                      className="font-mono text-[9px] text-prussian hover:underline shrink-0"
                    >
                      {showBeautySliders ? 'Hide' : 'Fine-tune'}
                    </button>
                  )}
                </div>

                <div className="flex gap-2 overflow-x-auto max-w-full pb-1 thin-scroll -mx-1 px-1">
                  {BEAUTY_PRESETS.map((bp) => {
                    const active = beautyPreset === bp.id;
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => handleSelectBeautyPreset(bp.id)}
                        className={`shrink-0 rounded-full px-2.5 py-1 flex items-center gap-1.5 border text-[10.5px] transition-all ${
                          active
                            ? 'border-[#d65b84] bg-[#fff2f6] text-[#9c2850] font-semibold shadow-sm'
                            : 'border-[#122e66]/12 bg-white/80 text-[#3c4d6b] hover:border-[#d65b84]/45'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-white shadow-sm shrink-0"
                          style={{ background: bp.swatch }}
                        />
                        <span className="whitespace-nowrap">{bp.label}</span>
                      </button>
                    );
                  })}
                </div>

                {beautyPreset !== 'none' && showBeautySliders && (
                  <div className="space-y-1.5 pt-1 bg-white/55 rounded-xl px-3 py-2 border border-[#122e66]/8">
                    <SmoothSlider
                      label="Clean Skin"
                      value={beautyLevels.smooth}
                      min={0}
                      max={100}
                      defaultValue={getBeautyPreset(beautyPreset).levels.smooth}
                      suffix="%"
                      onChange={(v) => setBeautyLevels((prev) => ({ ...prev, smooth: v }))}
                    />
                    <SmoothSlider
                      label="Blush"
                      value={beautyLevels.blush}
                      min={0}
                      max={100}
                      defaultValue={getBeautyPreset(beautyPreset).levels.blush}
                      suffix="%"
                      onChange={(v) => setBeautyLevels((prev) => ({ ...prev, blush: v }))}
                    />
                    <SmoothSlider
                      label="Lip Tint"
                      value={beautyLevels.lip}
                      min={0}
                      max={100}
                      defaultValue={getBeautyPreset(beautyPreset).levels.lip}
                      suffix="%"
                      onChange={(v) => setBeautyLevels((prev) => ({ ...prev, lip: v }))}
                    />
                  </div>
                )}
              </div>

              {/* Live AR Face-Tracking Christmas Props */}
              <div className="space-y-1.5 border-t border-[#122e66]/10 pt-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="mono-label text-[9px] text-ink-muted">AR Props</span>
                  <span className="font-mono text-[8.5px] text-ink-muted/80">live tracking</span>
                </div>
                <div className="flex gap-2 overflow-x-auto max-w-full pb-0.5 thin-scroll -mx-1 px-1">
                  {FACE_AR_FILTERS.map((opt) => {
                    const active = arFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setArFilter(opt.id)}
                        className={`shrink-0 rounded-full px-2.5 py-1 flex items-center gap-1.5 border text-[10.5px] transition-all ${
                          active
                            ? 'border-[#1746ad] bg-[#eef4ff] text-[#0f3a9a] font-semibold shadow-sm'
                            : 'border-[#122e66]/12 bg-white/80 text-[#3c4d6b] hover:border-[#1746ad]/40'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] leading-none"
                          style={{ background: opt.swatch }}
                        >
                          {opt.icon}
                        </span>
                        <span className="whitespace-nowrap">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <SmoothSlider
                label="Light"
                value={exposureEv}
                min={-15}
                max={15}
                defaultValue={0}
                bipolar
                onChange={setExposureEv}
              />
            </div>

            {/* Camera Controls — 100% crisp flat sharp typewriter buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <div className="flex">
                {[3, 5, 0].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setCountdownSeconds(sec)}
                    className={`px-3 py-2 text-[10px] -ml-[1.5px] first:ml-0 ${
                      countdownSeconds === sec ? 'btn-solid z-10' : 'btn-outline'
                    }`}
                  >
                    {sec === 0 ? '0S' : `${sec}S`}
                  </button>
                ))}
              </div>

              {autoRunning ? (
                <button
                  type="button"
                  onClick={cancelTimers}
                  className="btn-solid px-6 py-2.5 text-[11px]"
                >
                  STOP AUTO
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!camera.isReady || countdown !== null}
                    onClick={startCountdownShot}
                    className="btn-solid px-6 py-2.5 text-[11px]"
                  >
                    {countdown !== null
                      ? `IN ${countdown}...`
                      : retakeIndex !== null
                      ? `RETAKE #${retakeIndex + 1}`
                      : 'CAPTURE'}
                  </button>

                  <button
                    type="button"
                    disabled={!camera.isReady || countdown !== null}
                    onClick={startAutoSession}
                    className="btn-outline px-4 py-2.5 text-[10.5px]"
                  >
                    {`AUTO ALL (${slotCount})`}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => onSwitchMode('upload')}
                className="btn-outline px-4 py-2.5 text-[10px]"
              >
                UPLOAD INSTEAD
              </button>
            </div>

            <p className="mono-label text-[9px] text-ink-muted opacity-75">
              TIP: PRESS SPACEBAR TO CAPTURE · CLICK ANY SLOT TO RETAKE
            </p>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center gap-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleUploadFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`w-full max-w-2xl border-[1.5px] border-dashed border-[#0b2f78] p-7 text-center cursor-pointer transition-colors bg-white/75 ${
                isDragging ? 'bg-[#e6eefb]' : 'hover:bg-white'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  void handleUploadFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <p className="font-serif text-2xl text-[#1e2634]">
                Drop photos here or click to browse
              </p>
              <p className="mono-label mt-1.5 text-[10px] text-ink-muted">
                SELECT UP TO {slotCount} IMAGES · JPG, PNG, OR WEBP
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleLoadSamples}
                className="btn-solid px-4 py-2 text-[10px]"
              >
                ✦ SAMPLE WINTER PHOTOS
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('camera')}
                className="btn-outline px-4 py-2 text-[10px]"
              >
                USE CAMERA INSTEAD
              </button>
            </div>
          </div>
        )}

        {/* Slot Filmstrip */}
        <div className="w-full max-w-3xl">
          <div
            className="grid gap-3 justify-center"
            style={{
              gridTemplateColumns: `repeat(${Math.min(slotCount, 6)}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: slotCount }).map((_, idx) => {
              const slotPhoto = photos[idx];
              const isSelected = selectedSlot === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedSlot(idx);
                    if (mode === 'camera' && slotPhoto) {
                      setRetakeIndex(idx);
                    } else if (mode === 'upload' && !slotPhoto) {
                      singleFileRef.current?.click();
                    }
                  }}
                  className={`relative aspect-[3/4] border-[1.5px] bg-[#fbfaf6] overflow-hidden transition-all ${
                    isSelected || retakeIndex === idx
                      ? 'border-prussian ring-2 ring-prussian/25'
                      : 'border-[#0b2f78]/30 hover:border-prussian'
                  }`}
                >
                  {slotPhoto ? (
                    <img
                      src={slotPhoto.dataUrl}
                      alt={`Slot ${idx + 1}`}
                      className="w-full h-full object-cover"
                      style={{
                        transform: `scale(${slotPhoto.zoom}) translate(${
                          slotPhoto.offsetX * 12
                        }%, ${slotPhoto.offsetY * 12}%)`,
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1 mono-label text-[10px] text-ink-muted/65">
                      <span className="text-lg font-sans font-light">+</span>
                      <span>{idx + 1}</span>
                    </div>
                  )}
                  <span className="absolute bottom-1 left-1 bg-[#0b2f78] text-white font-mono text-[9px] px-1.5 py-0.5">
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          <input
            ref={singleFileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handleUploadFiles(e.target.files, selectedSlot);
              e.target.value = '';
            }}
          />

          {/* Per-slot Controls (crop in upload, retake/clear in camera) */}
          {activeSlotPhoto && (
            <div className="mt-4 y2k-window p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mono-label text-[10px] text-prussian font-semibold">
                  SLOT {selectedSlot + 1}
                </span>
                {mode === 'upload' && (
                  <button
                    type="button"
                    onClick={() => singleFileRef.current?.click()}
                    className="btn-outline px-2.5 py-1 text-[9.5px]"
                  >
                    REPLACE
                  </button>
                )}
                {mode === 'camera' && (
                  <button
                    type="button"
                    onClick={() => setRetakeIndex(selectedSlot)}
                    className="btn-outline px-2.5 py-1 text-[9.5px]"
                  >
                    RETAKE
                  </button>
                )}
                <button
                  type="button"
                  disabled={selectedSlot === 0}
                  onClick={() => swapSlots(selectedSlot, selectedSlot - 1)}
                  className="btn-outline px-2 py-1 text-[9.5px]"
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={selectedSlot >= slotCount - 1}
                  onClick={() => swapSlots(selectedSlot, selectedSlot + 1)}
                  className="btn-outline px-2 py-1 text-[9.5px]"
                >
                  →
                </button>
                <button
                  type="button"
                  onClick={() => clearSlot(selectedSlot)}
                  className="btn-outline px-2.5 py-1 text-[9.5px]"
                >
                  CLEAR
                </button>
              </div>

              {mode === 'upload' && (
                <div className="flex items-center gap-4 flex-1 min-w-[220px] max-w-[380px]">
                  <label className="flex items-center gap-2 flex-1">
                    <span className="mono-label text-[9.5px] text-ink-muted">Zoom</span>
                    <input
                      type="range"
                      min={1}
                      max={2.2}
                      step={0.05}
                      value={activeSlotPhoto.zoom}
                      onChange={(e) => updateSelectedPhoto({ zoom: Number(e.target.value) })}
                      className="studio-slider"
                    />
                  </label>
                  <label className="flex items-center gap-2 flex-1">
                    <span className="mono-label text-[9.5px] text-ink-muted">X</span>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={activeSlotPhoto.offsetX}
                      onChange={(e) => updateSelectedPhoto({ offsetX: Number(e.target.value) })}
                      className="studio-slider"
                    />
                  </label>
                  <label className="flex items-center gap-2 flex-1">
                    <span className="mono-label text-[9.5px] text-ink-muted">Y</span>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={activeSlotPhoto.offsetY}
                      onChange={(e) => updateSelectedPhoto({ offsetY: Number(e.target.value) })}
                      className="studio-slider"
                    />
                  </label>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer navigation */}
        <div className="flex items-center justify-between w-full max-w-3xl pt-1">
          <button
            type="button"
            onClick={onBack}
            className="btn-outline px-5 py-2.5 text-[10.5px]"
          >
            ← CHANGE FRAME
          </button>

          <button
            type="button"
            disabled={!isComplete}
            onClick={onNext}
            className="btn-solid px-7 py-2.5 text-[11px]"
          >
            CUSTOMISE FRAME →
          </button>
        </div>
      </div>
    </PaperCanvas>
  );
};
