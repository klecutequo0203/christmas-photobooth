import { useCallback, useEffect, useState } from 'react';

export function useUndoHistory<T>(initialState: T) {
  const [past, setPast] = useState<T[]>([]);
  const [present, setPresent] = useState<T>(initialState);
  const [future, setFuture] = useState<T[]>([]);

  const pushState = useCallback(
    (next: T | ((prev: T) => T)) => {
      setPresent((current) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(current) : next;
        setPast((p) => [...p.slice(-39), current]);
        setFuture([]);
        return resolved;
      });
    },
    []
  );

  const replacePresent = useCallback((next: T | ((prev: T) => T)) => {
    setPresent((current) =>
      typeof next === 'function' ? (next as (p: T) => T)(current) : next
    );
  }, []);

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setPresent((current) => {
        setFuture((f) => [current, ...f.slice(0, 39)]);
        return previous;
      });
      return p.slice(0, -1);
    });
  }, []);

  const reset = useCallback((value: T) => {
    setPast([]);
    setFuture([]);
    setPresent(value);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isTyping) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo]);

  return {
    state: present,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    pushState,
    replacePresent,
    undo,
    reset,
  };
}
