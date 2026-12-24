import { useCallback, useEffect, useRef, useState } from 'react';

interface UseBackgroundMusicOptions {
  src: string;
  defaultEnabled?: boolean;
  volume?: number;
}

export function useBackgroundMusic({
  src,
  defaultEnabled = true,
  volume = 0.45,
}: UseBackgroundMusicOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(defaultEnabled);
  const musicEnabledRef = useRef<boolean>(defaultEnabled);

  useEffect(() => {
    musicEnabledRef.current = musicEnabled;
  }, [musicEnabled]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.loop = true;
    audio.volume = volume;

    const handleEnded = () => {
      if (!musicEnabledRef.current) return;
      audio.currentTime = 0;
      void audio.play().catch(() => {});
    };

    audio.addEventListener('ended', handleEnded);

    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', tryUnlock, true);
      window.removeEventListener('keydown', tryUnlock, true);
      window.removeEventListener('touchstart', tryUnlock, true);
      window.removeEventListener('touchend', tryUnlock, true);
      window.removeEventListener('click', tryUnlock, true);
    };

    const tryUnlock = () => {
      if (!musicEnabledRef.current) {
        removeUnlockListeners();
        return;
      }
      void audio
        .play()
        .then(() => {
          removeUnlockListeners();
        })
        .catch(() => {
          // Keep listeners active until a qualifying iOS Safari gesture succeeds
        });
    };

    if (musicEnabled) {
      void audio.play().catch(() => {
        window.addEventListener('pointerdown', tryUnlock, true);
        window.addEventListener('keydown', tryUnlock, true);
        window.addEventListener('touchstart', tryUnlock, true);
        window.addEventListener('touchend', tryUnlock, true);
        window.addEventListener('click', tryUnlock, true);
      });
    } else {
      audio.pause();
    }

    return () => {
      audio.removeEventListener('ended', handleEnded);
      removeUnlockListeners();
    };
  }, [src, volume, musicEnabled]);

  const toggleMusic = useCallback(() => {
    const next = !musicEnabledRef.current;
    musicEnabledRef.current = next;
    const audio = audioRef.current;
    // Call play/pause synchronously inside the click gesture for iOS Safari
    if (audio) {
      if (next) {
        audio.loop = true;
        audio.volume = volume;
        void audio.play().catch(() => {});
      } else {
        audio.pause();
      }
    }
    setMusicEnabled(next);
  }, [volume]);

  return {
    audioRef,
    musicEnabled,
    toggleMusic,
  };
}
