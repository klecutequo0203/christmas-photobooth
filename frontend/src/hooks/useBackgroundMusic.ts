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

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.loop = true;
    audio.volume = volume;

    const handleEnded = () => {
      if (!musicEnabled) return;
      audio.currentTime = 0;
      void audio.play().catch(() => {});
    };

    audio.addEventListener('ended', handleEnded);

    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', tryUnlock, true);
      window.removeEventListener('keydown', tryUnlock, true);
      window.removeEventListener('touchstart', tryUnlock, true);
    };

    const tryUnlock = () => {
      if (!musicEnabled) {
        removeUnlockListeners();
        return;
      }
      void audio
        .play()
        .then(() => {
          removeUnlockListeners();
        })
        .catch(() => {
          // Keep listeners active until a qualifying gesture succeeds
        });
    };

    if (musicEnabled) {
      void audio.play().catch(() => {
        window.addEventListener('pointerdown', tryUnlock, true);
        window.addEventListener('keydown', tryUnlock, true);
        window.addEventListener('touchstart', tryUnlock, true);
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
    setMusicEnabled((prev) => {
      const next = !prev;
      const audio = audioRef.current;
      if (audio) {
        if (next) {
          audio.loop = true;
          audio.volume = volume;
          void audio.play().catch(() => {});
        } else {
          audio.pause();
        }
      }
      return next;
    });
  }, [volume]);

  return {
    audioRef,
    musicEnabled,
    toggleMusic,
  };
}
