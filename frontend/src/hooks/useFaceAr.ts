import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FaceArFilterId,
  FaceLandmarkPoint,
  drawFaceArFilter,
} from '../engine/faceArRenderer';
import {
  BeautyLevels,
  BeautyPresetId,
  drawBeautyMakeup,
} from '../engine/beautyMakeup';
import { Y2K_SPARKLE_STAR_URLS, preloadStickers } from '../engine/stickerPaths';

export type FaceArStatus = 'idle' | 'loading' | 'tracking' | 'no-face' | 'error';

interface UseFaceArOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  active: boolean;
  filterId: FaceArFilterId;
  beautyPreset: BeautyPresetId;
  beautyLevels: BeautyLevels;
}

const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

function smoothFaces(
  prev: FaceLandmarkPoint[][],
  next: FaceLandmarkPoint[][],
  alpha = 0.45
): FaceLandmarkPoint[][] {
  if (prev.length !== next.length) return next;
  return next.map((face, fi) => {
    const pFace = prev[fi];
    if (!pFace || pFace.length !== face.length) return face;
    return face.map((pt, pi) => ({
      x: pFace[pi].x + (pt.x - pFace[pi].x) * alpha,
      y: pFace[pi].y + (pt.y - pFace[pi].y) * alpha,
      z: pt.z,
    }));
  });
}

export function useFaceAr({
  videoRef,
  active,
  filterId,
  beautyPreset,
  beautyLevels,
}: UseFaceArOptions) {
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<{
    detectForVideo: (
      video: HTMLVideoElement,
      timestampMs: number
    ) => { faceLandmarks?: FaceLandmarkPoint[][] };
    close?: () => void;
  } | null>(null);
  const latestFacesRef = useRef<FaceLandmarkPoint[][]>([]);
  const filterIdRef = useRef(filterId);
  const beautyPresetRef = useRef(beautyPreset);
  const beautyLevelsRef = useRef(beautyLevels);
  const [status, setStatus] = useState<FaceArStatus>('idle');

  useEffect(() => {
    filterIdRef.current = filterId;
  }, [filterId]);

  useEffect(() => {
    beautyPresetRef.current = beautyPreset;
  }, [beautyPreset]);

  useEffect(() => {
    beautyLevelsRef.current = beautyLevels;
  }, [beautyLevels]);

  const needsTracking = active && (filterId !== 'none' || beautyPreset !== 'none');

  const clearOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getLatestFaces = useCallback(() => latestFacesRef.current, []);

  // Preload Y2K stars when sparkle AR filters are chosen
  useEffect(() => {
    if (filterId === 'y2k-sparkles' || filterId === 'xmas-combo') {
      void preloadStickers([...Y2K_SPARKLE_STAR_URLS]);
    }
  }, [filterId]);

  useEffect(() => {
    if (!needsTracking) {
      latestFacesRef.current = [];
      clearOverlay();
      setStatus('idle');
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lastDetectMs = 0;

    const runLoop = (now: number) => {
      if (cancelled) return;
      const video = videoRef.current;
      const canvas = overlayCanvasRef.current;
      const landmarker = landmarkerRef.current;

      if (
        video &&
        canvas &&
        landmarker &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        now - lastDetectMs >= 32
      ) {
        lastDetectMs = now;
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        try {
          const result = landmarker.detectForVideo(video, now);
          const rawFaces = result.faceLandmarks ?? [];
          const smoothed = smoothFaces(latestFacesRef.current, rawFaces);
          latestFacesRef.current = smoothed;

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (smoothed.length > 0) {
              if (beautyPresetRef.current !== 'none') {
                drawBeautyMakeup(
                  ctx,
                  video,
                  canvas.width,
                  canvas.height,
                  smoothed,
                  beautyPresetRef.current,
                  beautyLevelsRef.current,
                  false
                );
              }
              if (filterIdRef.current !== 'none') {
                drawFaceArFilter(
                  ctx,
                  canvas.width,
                  canvas.height,
                  smoothed,
                  filterIdRef.current,
                  now,
                  false
                );
              }
              setStatus('tracking');
            } else {
              setStatus('no-face');
            }
          }
        } catch {
          setStatus('error');
        }
      }

      rafId = requestAnimationFrame(runLoop);
    };

    const initAndStart = async () => {
      if (!landmarkerRef.current) {
        setStatus('loading');
        try {
          const vision = await import('@mediapipe/tasks-vision');
          const fileset = await vision.FilesetResolver.forVisionTasks(WASM_CDN);
          let instance;
          try {
            instance = await vision.FaceLandmarker.createFromOptions(fileset, {
              baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: 'GPU' },
              runningMode: 'VIDEO',
              numFaces: 2,
            });
          } catch {
            instance = await vision.FaceLandmarker.createFromOptions(fileset, {
              baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: 'CPU' },
              runningMode: 'VIDEO',
              numFaces: 2,
            });
          }
          if (cancelled) {
            instance.close?.();
            return;
          }
          landmarkerRef.current = instance;
        } catch {
          if (!cancelled) setStatus('error');
          return;
        }
      }
      if (!cancelled) {
        rafId = requestAnimationFrame(runLoop);
      }
    };

    void initAndStart();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      clearOverlay();
    };
  }, [needsTracking, videoRef, clearOverlay]);

  useEffect(() => {
    return () => {
      landmarkerRef.current?.close?.();
      landmarkerRef.current = null;
    };
  }, []);

  return {
    overlayCanvasRef,
    status,
    getLatestFaces,
  };
}
