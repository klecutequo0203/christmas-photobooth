import { useCallback, useEffect, useRef, useState } from 'react';

export interface TiltPolishState {
  rotateX: number; // degrees
  rotateY: number; // degrees
  glareX: number; // 0..100 %
  glareY: number; // 0..100 %
  glareOpacity: number; // 0..1
  shadowX: number; // px
  shadowY: number; // px
  isHovering: boolean;
}

export const NEUTRAL_TILT: TiltPolishState = {
  rotateX: 0,
  rotateY: 0,
  glareX: 50,
  glareY: 50,
  glareOpacity: 0,
  shadowX: 0,
  shadowY: 22,
  isHovering: false,
};

/**
 * Pure calculation mapping pointer coordinates inside a card box to 3D tilt + glossy sheen.
 */
export function computeTiltPolishTarget(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  maxDeg = 14
): TiltPolishState {
  const safeW = Math.max(1, rect.width);
  const safeH = Math.max(1, rect.height);
  const nx = Math.max(0, Math.min(1, (clientX - rect.left) / safeW));
  const ny = Math.max(0, Math.min(1, (clientY - rect.top) / safeH));

  const dx = (nx - 0.5) * 2; // -1..1
  const dy = (ny - 0.5) * 2; // -1..1

  return {
    rotateX: -dy * maxDeg,
    rotateY: dx * maxDeg,
    glareX: nx * 100,
    glareY: ny * 100,
    glareOpacity: 0.52,
    shadowX: -dx * 22,
    shadowY: 24 - dy * 12,
    isHovering: true,
  };
}

export function useTiltPolish(maxDeg = 14) {
  const targetRef = useRef<TiltPolishState>(NEUTRAL_TILT);
  const currentRef = useRef<TiltPolishState>(NEUTRAL_TILT);
  const rafRef = useRef<number | null>(null);
  const [tilt, setTilt] = useState<TiltPolishState>(NEUTRAL_TILT);

  const runSpringLoop = useCallback(() => {
    const c = currentRef.current;
    const t = targetRef.current;
    const k = 0.14;

    const next: TiltPolishState = {
      rotateX: c.rotateX + (t.rotateX - c.rotateX) * k,
      rotateY: c.rotateY + (t.rotateY - c.rotateY) * k,
      glareX: c.glareX + (t.glareX - c.glareX) * k,
      glareY: c.glareY + (t.glareY - c.glareY) * k,
      glareOpacity: c.glareOpacity + (t.glareOpacity - c.glareOpacity) * k,
      shadowX: c.shadowX + (t.shadowX - c.shadowX) * k,
      shadowY: c.shadowY + (t.shadowY - c.shadowY) * k,
      isHovering: t.isHovering,
    };
    currentRef.current = next;
    setTilt(next);

    const delta =
      Math.abs(t.rotateX - next.rotateX) +
      Math.abs(t.rotateY - next.rotateY) +
      Math.abs(t.glareOpacity - next.glareOpacity);

    if (delta > 0.015) {
      rafRef.current = requestAnimationFrame(runSpringLoop);
    } else {
      currentRef.current = t;
      setTilt(t);
      rafRef.current = null;
    }
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(runSpringLoop);
    }
  }, [runSpringLoop]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      targetRef.current = computeTiltPolishTarget(e.clientX, e.clientY, rect, maxDeg);
      ensureLoop();
    },
    [ensureLoop, maxDeg]
  );

  const handlePointerLeave = useCallback(() => {
    targetRef.current = NEUTRAL_TILT;
    ensureLoop();
  }, [ensureLoop]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return {
    tilt,
    handlePointerMove,
    handlePointerLeave,
  };
}
