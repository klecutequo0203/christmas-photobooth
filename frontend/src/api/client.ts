import { ExportSize, FrameTemplate, PaletteId, SavedPrint, StickerDef } from '../types/photobooth';
import { FALLBACK_FRAMES, FALLBACK_STICKERS } from './fallbackCatalog';

export interface SavePrintPayload {
  imageDataUrl: string;
  frameId: string;
  paletteId: PaletteId;
  exportSize: ExportSize;
  caption: string;
}

export async function fetchFrames(): Promise<{ frames: FrameTemplate[]; fromBackend: boolean }> {
  try {
    const res = await fetch('/api/frames');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data.frames) && data.frames.length > 0) {
      return { frames: data.frames, fromBackend: true };
    }
  } catch {
    // Fallback keeps UI usable if backend is temporarily offline
  }
  return { frames: FALLBACK_FRAMES, fromBackend: false };
}

export async function fetchStickers(): Promise<{ stickers: StickerDef[]; fromBackend: boolean }> {
  try {
    const res = await fetch('/api/stickers');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data.stickers) && data.stickers.length > 0) {
      return { stickers: data.stickers, fromBackend: true };
    }
  } catch {
    // Fallback keeps UI usable if backend is temporarily offline
  }
  return { stickers: FALLBACK_STICKERS, fromBackend: false };
}

export async function savePrintToBackend(payload: SavePrintPayload): Promise<SavedPrint> {
  const res = await fetch('/api/prints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Failed to save print (${res.status})`);
  }
  return data as SavedPrint;
}

export async function fetchSavedPrint(id: string): Promise<SavedPrint> {
  const res = await fetch(`/api/prints/${encodeURIComponent(id)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Print not found');
  }
  return data as SavedPrint;
}
