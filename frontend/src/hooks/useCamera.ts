import { useCallback, useEffect, useRef, useState } from 'react';
import { CameraFxId, applyCameraFxToCanvas } from '../engine/cameraFx';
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

export function useCamera(active: boolean) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestIdRef = useRef(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mirrored, setMirrored] = useState(true);

  const stopCamera = useCallback(() => {
    // Invalidate any in-flight getUserMedia request so StrictMode unmounts never race
    requestIdRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    setIsLoading(false);
    setIsReady(false);
  }, []);

  const acquireStream = async (): Promise<MediaStream> => {
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'OverconstrainedError' || name === 'NotFoundError') {
        try {
          return await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user' },
            audio: false,
          });
        } catch {
          return await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
      }
      throw err;
    }
  };

  const waitForVideoReady = (video: HTMLVideoElement): Promise<void> => {
    if (video.readyState >= 2 && video.videoWidth > 0) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const onReady = () => {
        if (video.readyState >= 2 && video.videoWidth > 0) {
          video.removeEventListener('loadeddata', onReady);
          video.removeEventListener('canplay', onReady);
          video.removeEventListener('playing', onReady);
          resolve();
        }
      };
      video.addEventListener('loadeddata', onReady);
      video.addEventListener('canplay', onReady);
      video.addEventListener('playing', onReady);
    });
  };

  const startCamera = useCallback(async () => {
    const myRequestId = ++requestIdRef.current;
    setError(null);
    setIsReady(false);
    setIsLoading(true);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      if (requestIdRef.current === myRequestId) {
        setError('Camera access is not supported in this browser. Switch to Upload Photos.');
        setIsLoading(false);
      }
      return;
    }

    try {
      const stream = await acquireStream();

      // If unmounted or restarted while waiting for permission, release tracks immediately
      if (requestIdRef.current !== myRequestId) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        setIsLoading(false);
        return;
      }

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');

      await waitForVideoReady(video);
      if (requestIdRef.current !== myRequestId) return;

      try {
        await video.play();
      } catch (playErr) {
        // Ignore benign AbortError from rapid mount/remount or browser autoplay handoff
        if (playErr instanceof Error && playErr.name === 'AbortError') {
          if (requestIdRef.current !== myRequestId) return;
        } else {
          throw playErr;
        }
      }

      if (requestIdRef.current === myRequestId) {
        setIsReady(true);
        setIsLoading(false);
        setError(null);
      }
    } catch (err) {
      if (requestIdRef.current !== myRequestId) return;
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError('Camera permission was blocked. Allow camera access in your browser bar, then tap Retry.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('No camera detected on this device. Connect a webcam or switch to Upload Photos.');
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setError('Camera is currently busy in another app. Close it and tap Retry.');
      } else {
        setError('Could not start your camera. Tap Retry or switch to Upload Photos.');
      }
      setIsReady(false);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) {
      void startCamera();
    } else {
      stopCamera();
    }
    return stopCamera;
  }, [active, startCamera, stopCamera]);

  const captureFrame = useCallback(
    (options?: {
      fxId?: CameraFxId;
      exposureEv?: number;
      arFilter?: FaceArFilterId;
      arFaces?: FaceLandmarkPoint[][];
      beautyPreset?: BeautyPresetId;
      beautyLevels?: BeautyLevels;
    }): string | null => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;
      const maxDim = 1280;
      const rawW = video.videoWidth;
      const rawH = video.videoHeight;
      const scale = Math.min(1, maxDim / Math.max(rawW, rawH));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(rawW * scale));
      canvas.height = Math.max(1, Math.round(rawH * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.save();
      if (mirrored) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      applyCameraFxToCanvas(
        ctx,
        canvas.width,
        canvas.height,
        options?.fxId ?? 'natural',
        options?.exposureEv ?? 0
      );

      if (
        options?.beautyPreset &&
        options.beautyPreset !== 'none' &&
        options.arFaces &&
        options.arFaces.length > 0
      ) {
        drawBeautyMakeup(
          ctx,
          ctx.canvas,
          canvas.width,
          canvas.height,
          options.arFaces,
          options.beautyPreset,
          options.beautyLevels,
          mirrored
        );
      }

      if (
        options?.arFilter &&
        options.arFilter !== 'none' &&
        options.arFaces &&
        options.arFaces.length > 0
      ) {
        drawFaceArFilter(
          ctx,
          canvas.width,
          canvas.height,
          options.arFaces,
          options.arFilter,
          performance.now(),
          mirrored
        );
      }

      return canvas.toDataURL('image/jpeg', 0.92);
    },
    [mirrored]
  );

  return {
    videoRef,
    isLoading,
    isReady,
    error,
    mirrored,
    setMirrored,
    startCamera,
    stopCamera,
    captureFrame,
  };
}
