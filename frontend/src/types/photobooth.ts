import type { IgFilterId } from '../engine/igFilters';

export type AppMode = 'camera' | 'upload';
export type AppStep = 'home' | 'frame' | 'capture' | 'customize' | 'print' | 'result';

export type PaletteId = 'winter-blue' | 'y2k-silver' | 'crimson-pine' | 'warm-gold';
export type PhotoPresetId =
  | 'original'
  | 'cyanotype'
  | 'christmas-red-gold'
  | 'lily-blush'
  | 'magical-star'
  | 'digicam-00'
  | 'flash-noir'
  | 'icy-angel'
  | 'chrome-00'
  | 'holiday-warm';

export type FrameStyleId =
  | 'cyanotype'
  | 'white-stamp'
  | 'chrome'
  | 'icy-frost'
  | 'dark-gothic'
  | 'dreamy-gem';
export type FrameColorMode = 'theme' | 'white' | 'frosted';
export type BorderStyle = 'straight' | 'stamp';
export type ExportSize = 'strip' | 'square' | 'story';
export type CaptionFont = 'script' | 'serif' | 'y2k' | 'mono';
export type BrushMode = 'off' | 'snow' | 'sparkles';
export type StickerCategory = 'halftone' | 'cyber' | 'comic' | 'character';
export type StickerTint = 'auto' | 'white' | 'chrome' | 'ice' | 'black';
export type PolishFinish = 'glossy' | 'pearl' | 'matte';

export interface FrameSlot {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FrameTemplate {
  id: string;
  name: string;
  subtitle: string;
  photoCount: number;
  width: number;
  height: number;
  footerY: number;
  footerHeight: number;
  slots: FrameSlot[];
}

export interface StickerDef {
  id: string;
  name: string;
  category: StickerCategory;
  imageUrl: string;
  tintable: boolean;
  aspectRatio: number;
}

export interface PhotoSlotData {
  id: string;
  dataUrl: string;
  zoom: number;
  offsetX: number; // -1..1
  offsetY: number; // -1..1
}

export interface PlacedSticker {
  uid: string;
  stickerId: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  scale: number; // relative to frame width (e.g. 0.22)
  rotation: number; // radians
}

export interface BrushPoint {
  x: number;
  y: number;
  seed: number;
  sizeJitter: number;
}

export interface BrushStroke {
  id: string;
  mode: 'snow' | 'sparkles';
  size: number;
  points: BrushPoint[];
}

export interface DecorationHistoryState {
  stickers: PlacedSticker[];
  strokes: BrushStroke[];
}

export interface CustomizeState {
  paletteId: PaletteId;
  photoPreset: PhotoPresetId;
  igFilter: IgFilterId;
  igFilterStrength: number; // 0..100
  frameStyle: FrameStyleId;
  colorDensity: number; // 0..100
  exposure: number; // -50..50
  contrast: number; // -50..50
  paper: number; // 0..100
  frost: number; // 0..100
  glow: number; // 0..100
  frameColorMode: FrameColorMode;
  borderStyle: BorderStyle;
  stickerTint: StickerTint;
  caption: string;
  captionFont: CaptionFont;
  showDateStamp: boolean;
  brushMode: BrushMode;
  brushSize: number; // 10..64
  exportSize: ExportSize;
}

export interface SavedPrint {
  id: string;
  sharePath: string;
  imageUrl: string;
  createdAt: string;
  frameId: string;
  paletteId: PaletteId;
  exportSize: ExportSize;
  caption: string;
}

export const DEFAULT_CUSTOMIZE: CustomizeState = {
  paletteId: 'winter-blue',
  photoPreset: 'cyanotype',
  igFilter: 'none',
  igFilterStrength: 100,
  frameStyle: 'cyanotype',
  colorDensity: 90,
  exposure: 4,
  contrast: 12,
  paper: 34,
  frost: 42,
  glow: 26,
  frameColorMode: 'theme',
  borderStyle: 'stamp',
  stickerTint: 'auto',
  caption: 'Merry Christmas 🎄',
  captionFont: 'script',
  showDateStamp: true,
  brushMode: 'off',
  brushSize: 30,
  exportSize: 'strip',
};
