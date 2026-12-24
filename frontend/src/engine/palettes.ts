import {
  CustomizeState,
  FrameColorMode,
  FrameStyleId,
  PaletteId,
  PhotoPresetId,
} from '../types/photobooth';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface PaletteConfig {
  id: PaletteId;
  label: string;
  swatch: string;
  shadow: RgbColor;
  midtone: RgbColor;
  highlight: RgbColor;
  frameDark: RgbColor;
  frameWash: RgbColor;
  backdropLight: string;
}

export interface PhotoPresetConfig {
  id: PhotoPresetId;
  label: string;
  subtitle: string;
  swatch: string;
  kind: 'none' | 'duotone' | 'film';
  // For split-tone film presets preserving real portrait skin tones
  saturation?: number; // 0..1.5
  shadowTint?: RgbColor;
  highlightTint?: RgbColor;
  tintStrength?: number; // 0..1
  lift?: number; // black point lift 0..35
  patch: Partial<CustomizeState>;
}

export interface FrameStyleConfig {
  id: FrameStyleId;
  label: string;
  previewCss: string;
  isDark: boolean;
}

export const FRAME_STYLES: FrameStyleConfig[] = [
  {
    id: 'cyanotype',
    label: 'Cyanotype',
    previewCss: 'linear-gradient(145deg, #1b54b8 0%, #092b76 100%)',
    isDark: true,
  },
  {
    id: 'white-stamp',
    label: 'White Stamp',
    previewCss: 'linear-gradient(145deg, #faf9f4 0%, #ebe8df 100%)',
    isDark: false,
  },
  {
    id: 'chrome',
    label: 'Y2K Chrome',
    previewCss: 'linear-gradient(135deg, #f8fafd 0%, #b7c3d6 45%, #edf2f9 75%, #8f9eb5 100%)',
    isDark: false,
  },
  {
    id: 'icy-frost',
    label: 'Icy Star',
    previewCss: 'linear-gradient(160deg, #dce8f8 0%, #eef4fc 52%, #b8cde8 100%)',
    isDark: false,
  },
  {
    id: 'dark-gothic',
    label: 'Dark Film',
    previewCss: 'linear-gradient(145deg, #2d3240 0%, #0e1118 100%)',
    isDark: true,
  },
  {
    id: 'dreamy-gem',
    label: 'Dreamy Gem',
    previewCss: 'linear-gradient(145deg, #fff5fa 0%, #ecdce6 50%, #ffffff 100%)',
    isDark: false,
  },
];

export const PALETTES: Record<PaletteId, PaletteConfig> = {
  'winter-blue': {
    id: 'winter-blue',
    label: 'Winter Blue',
    swatch: '#103e9c',
    shadow: { r: 5, g: 29, b: 82 },
    midtone: { r: 25, g: 80, b: 181 },
    highlight: { r: 238, g: 244, b: 252 },
    frameDark: { r: 9, g: 43, b: 118 },
    frameWash: { r: 198, g: 215, b: 242 },
    backdropLight: '#e9eff8',
  },
  'y2k-silver': {
    id: 'y2k-silver',
    label: 'Y2K Silver',
    swatch: '#8f9eb6',
    shadow: { r: 22, g: 28, b: 40 },
    midtone: { r: 112, g: 126, b: 148 },
    highlight: { r: 246, g: 249, b: 253 },
    frameDark: { r: 44, g: 54, b: 74 },
    frameWash: { r: 220, g: 226, b: 236 },
    backdropLight: '#ecf0f5',
  },
  'crimson-pine': {
    id: 'crimson-pine',
    label: 'Crimson',
    swatch: '#7d1b29',
    shadow: { r: 48, g: 10, b: 18 },
    midtone: { r: 142, g: 30, b: 46 },
    highlight: { r: 250, g: 238, b: 233 },
    frameDark: { r: 132, g: 18, b: 28 },
    frameWash: { r: 248, g: 226, b: 196 },
    backdropLight: '#f8f1e4',
  },
  'warm-gold': {
    id: 'warm-gold',
    label: 'Champagne',
    swatch: '#8f6930',
    shadow: { r: 42, g: 28, b: 12 },
    midtone: { r: 150, g: 110, b: 52 },
    highlight: { r: 252, g: 246, b: 234 },
    frameDark: { r: 96, g: 68, b: 30 },
    frameWash: { r: 238, g: 228, b: 208 },
    backdropLight: '#f5f1e7',
  },
};

export const PALETTE_LIST: PaletteConfig[] = [
  PALETTES['winter-blue'],
  PALETTES['y2k-silver'],
  PALETTES['crimson-pine'],
  PALETTES['warm-gold'],
];

/**
 * Original (no FX) + 9 Photographic Film Presets inspired directly by the user's uploaded references.
 */
export const PHOTO_PRESETS: PhotoPresetConfig[] = [
  {
    id: 'original',
    label: 'Original',
    subtitle: 'No photo FX',
    swatch: 'linear-gradient(135deg, #ffffff 0%, #eef2f7 55%, #dce3ee 100%)',
    kind: 'none',
    patch: {
      photoPreset: 'original',
      igFilter: 'none',
      exposure: 0,
      contrast: 0,
      paper: 0,
      frost: 0,
      glow: 0,
    },
  },
  {
    id: 'cyanotype',
    label: 'Cyanotype',
    subtitle: 'Blue print',
    swatch: 'linear-gradient(135deg, #0b2f78 0%, #3d75dc 100%)',
    kind: 'duotone',
    patch: {
      photoPreset: 'cyanotype',
      igFilter: 'none',
      paletteId: 'winter-blue',
      frameStyle: 'cyanotype',
      colorDensity: 90,
      exposure: 4,
      contrast: 12,
      paper: 34,
      frost: 42,
      glow: 24,
      stickerTint: 'auto',
    },
  },
  {
    id: 'christmas-red-gold',
    label: 'Christmas',
    subtitle: 'Red & gold',
    swatch: 'linear-gradient(135deg, #a81420 0%, #dc352c 48%, #f7cb52 100%)',
    kind: 'film',
    saturation: 1.12,
    shadowTint: { r: 128, g: 14, b: 22 },
    highlightTint: { r: 255, g: 226, b: 118 },
    tintStrength: 0.48,
    lift: 8,
    patch: {
      photoPreset: 'christmas-red-gold',
      igFilter: 'none',
      paletteId: 'crimson-pine',
      frameStyle: 'cyanotype',
      colorDensity: 90,
      exposure: 6,
      contrast: 14,
      paper: 24,
      frost: 22,
      glow: 38,
      stickerTint: 'white',
    },
  },
  {
    id: 'lily-blush',
    label: 'Lily Blush',
    subtitle: 'Soft rose',
    swatch: 'linear-gradient(135deg, #e7c4cf 0%, #fff2f6 100%)',
    kind: 'film',
    saturation: 0.72,
    shadowTint: { r: 96, g: 72, b: 84 },
    highlightTint: { r: 255, g: 238, b: 244 },
    tintStrength: 0.32,
    lift: 18,
    patch: {
      photoPreset: 'lily-blush',
      igFilter: 'none',
      paletteId: 'warm-gold',
      frameStyle: 'dreamy-gem',
      colorDensity: 85,
      exposure: 14,
      contrast: -6,
      paper: 16,
      frost: 18,
      glow: 58,
      stickerTint: 'black',
    },
  },
  {
    id: 'magical-star',
    label: 'Magical Star',
    subtitle: 'Teal & gold',
    swatch: 'linear-gradient(135deg, #0c5478 0%, #f0c97a 100%)',
    kind: 'film',
    saturation: 0.92,
    shadowTint: { r: 8, g: 76, b: 108 },
    highlightTint: { r: 255, g: 241, b: 206 },
    tintStrength: 0.42,
    lift: 8,
    patch: {
      photoPreset: 'magical-star',
      igFilter: 'none',
      paletteId: 'winter-blue',
      frameStyle: 'icy-frost',
      colorDensity: 86,
      exposure: 6,
      contrast: 10,
      paper: 20,
      frost: 24,
      glow: 42,
      stickerTint: 'white',
    },
  },
  {
    id: 'digicam-00',
    label: 'Digicam 00',
    subtitle: 'Cool flash',
    swatch: 'linear-gradient(135deg, #4b6173 0%, #dce6ee 100%)',
    kind: 'film',
    saturation: 0.78,
    shadowTint: { r: 34, g: 56, b: 74 },
    highlightTint: { r: 242, g: 248, b: 255 },
    tintStrength: 0.24,
    lift: 4,
    patch: {
      photoPreset: 'digicam-00',
      igFilter: 'none',
      paletteId: 'y2k-silver',
      frameStyle: 'chrome',
      colorDensity: 82,
      exposure: 8,
      contrast: 16,
      paper: 14,
      frost: 10,
      glow: 20,
      stickerTint: 'chrome',
    },
  },
  {
    id: 'flash-noir',
    label: 'Flash Noir',
    subtitle: 'Dark editorial',
    swatch: 'linear-gradient(135deg, #171316 0%, #cfc6c2 100%)',
    kind: 'film',
    saturation: 0.34,
    shadowTint: { r: 24, g: 18, b: 22 },
    highlightTint: { r: 248, g: 242, b: 236 },
    tintStrength: 0.36,
    lift: 4,
    patch: {
      photoPreset: 'flash-noir',
      igFilter: 'none',
      paletteId: 'y2k-silver',
      frameStyle: 'dark-gothic',
      colorDensity: 90,
      exposure: 4,
      contrast: 26,
      paper: 30,
      frost: 16,
      glow: 26,
      stickerTint: 'chrome',
    },
  },
  {
    id: 'icy-angel',
    label: 'Icy Angel',
    subtitle: 'Airy sky',
    swatch: 'linear-gradient(135deg, #7aa8db 0%, #f4f9ff 100%)',
    kind: 'film',
    saturation: 0.68,
    shadowTint: { r: 44, g: 92, b: 148 },
    highlightTint: { r: 244, g: 250, b: 255 },
    tintStrength: 0.34,
    lift: 20,
    patch: {
      photoPreset: 'icy-angel',
      igFilter: 'none',
      paletteId: 'winter-blue',
      frameStyle: 'icy-frost',
      colorDensity: 80,
      exposure: 16,
      contrast: -4,
      paper: 20,
      frost: 52,
      glow: 44,
      stickerTint: 'white',
    },
  },
  {
    id: 'chrome-00',
    label: 'Chrome 00',
    subtitle: 'Silver mono',
    swatch: 'linear-gradient(135deg, #3c485e 0%, #e9eef6 100%)',
    kind: 'duotone',
    patch: {
      photoPreset: 'chrome-00',
      igFilter: 'none',
      paletteId: 'y2k-silver',
      frameStyle: 'chrome',
      colorDensity: 88,
      exposure: 8,
      contrast: 18,
      paper: 18,
      frost: 22,
      glow: 36,
      stickerTint: 'black',
    },
  },
  {
    id: 'holiday-warm',
    label: 'Warm Film',
    subtitle: 'Candlelight',
    swatch: 'linear-gradient(135deg, #5e2d24 0%, #f5dcb2 100%)',
    kind: 'film',
    saturation: 0.88,
    shadowTint: { r: 62, g: 30, b: 26 },
    highlightTint: { r: 255, g: 240, b: 214 },
    tintStrength: 0.36,
    lift: 10,
    patch: {
      photoPreset: 'holiday-warm',
      igFilter: 'none',
      paletteId: 'warm-gold',
      frameStyle: 'white-stamp',
      colorDensity: 84,
      exposure: 8,
      contrast: 8,
      paper: 28,
      frost: 14,
      glow: 36,
      stickerTint: 'auto',
    },
  },
];

// Backward-compatible alias for tests/imports
export const MOOD_PRESETS = PHOTO_PRESETS;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function rgbToCss(color: RgbColor, alpha = 1): string {
  const r = Math.round(clamp(color.r, 0, 255));
  const g = Math.round(clamp(color.g, 0, 255));
  const b = Math.round(clamp(color.b, 0, 255));
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveFrameBackground(
  paletteId: PaletteId,
  frameColorMode: FrameColorMode,
  colorDensity: number
): string {
  const palette = PALETTES[paletteId];
  if (frameColorMode === 'white') return '#fbfaf6';
  if (frameColorMode === 'frosted') {
    const t = clamp(colorDensity / 100, 0, 1) * 0.45;
    return rgbToCss(
      {
        r: lerp(242, palette.frameDark.r, t),
        g: lerp(246, palette.frameDark.g, t),
        b: lerp(252, palette.frameDark.b, t),
      },
      0.94
    );
  }
  const t = clamp(colorDensity / 100, 0, 1);
  return rgbToCss({
    r: lerp(palette.frameWash.r, palette.frameDark.r, t),
    g: lerp(palette.frameWash.g, palette.frameDark.g, t),
    b: lerp(palette.frameWash.b, palette.frameDark.b, t),
  });
}

export function resolveOverlayInk(
  paletteId: PaletteId,
  frameColorMode: FrameColorMode,
  colorDensity: number,
  frameStyle: FrameStyleId = 'cyanotype'
): string {
  if (frameStyle === 'dark-gothic') return '#f4f7ff';
  if (frameStyle === 'white-stamp') return '#0b2f78';
  if (frameStyle === 'chrome' || frameStyle === 'icy-frost' || frameStyle === 'dreamy-gem') {
    return '#15213b';
  }
  const palette = PALETTES[paletteId];
  if (frameColorMode === 'white' || frameColorMode === 'frosted') {
    return rgbToCss(palette.frameDark);
  }
  return colorDensity < 28 ? rgbToCss(palette.frameDark) : '#f7faff';
}

export function buildToneLut(
  paletteId: PaletteId,
  exposure: number,
  contrast: number
): Uint8Array {
  const palette = PALETTES[paletteId];
  const lut = new Uint8Array(256 * 3);
  const expBias = clamp(exposure, -50, 50) * 1.4;
  const contrastFactor = Math.pow((contrast + 100) / 100, 1.42);

  for (let i = 0; i < 256; i++) {
    const adjusted = clamp((i + expBias - 128) * contrastFactor + 128, 0, 255) / 255;
    const lum = adjusted * 0.72 + adjusted * adjusted * (3 - 2 * adjusted) * 0.28;

    let tr: number;
    let tg: number;
    let tb: number;
    if (lum < 0.54) {
      const k = lum / 0.54;
      tr = lerp(palette.shadow.r, palette.midtone.r, k);
      tg = lerp(palette.shadow.g, palette.midtone.g, k);
      tb = lerp(palette.shadow.b, palette.midtone.b, k);
    } else {
      const k = (lum - 0.54) / 0.46;
      const eased = k * k * 0.3 + k * 0.7;
      tr = lerp(palette.midtone.r, palette.highlight.r, eased);
      tg = lerp(palette.midtone.g, palette.highlight.g, eased);
      tb = lerp(palette.midtone.b, palette.highlight.b, eased);
    }

    const offset = i * 3;
    lut[offset] = Math.round(clamp(tr, 0, 255));
    lut[offset + 1] = Math.round(clamp(tg, 0, 255));
    lut[offset + 2] = Math.round(clamp(tb, 0, 255));
  }
  return lut;
}

/**
 * Monochrome duotone cyanotype/silver grading (kept for direct unit tests & duotone presets).
 */
export function applyToneAndDensityPixels(
  data: Uint8ClampedArray,
  paletteId: PaletteId,
  colorDensity: number,
  exposure: number,
  contrast: number
): void {
  const density = clamp(colorDensity / 100, 0, 1);
  const invDensity = 1 - density;
  const lut = buildToneLut(paletteId, exposure, contrast);
  const expBias = clamp(exposure, -50, 50) * 1.4;
  const contrastFactor = Math.pow((contrast + 100) / 100, 1.42);

  const rawLut = new Uint8Array(256);
  if (density < 0.999) {
    for (let i = 0; i < 256; i++) {
      rawLut[i] = Math.round(clamp((i + expBias - 128) * contrastFactor + 128, 0, 255));
    }
  }

  for (let i = 0; i < data.length; i += 4) {
    const r0 = data[i];
    const g0 = data[i + 1];
    const b0 = data[i + 2];
    const lumIdx = (r0 * 77 + g0 * 150 + b0 * 29) >> 8;
    const lo = lumIdx * 3;

    if (density >= 0.999) {
      data[i] = lut[lo];
      data[i + 1] = lut[lo + 1];
      data[i + 2] = lut[lo + 2];
    } else {
      data[i] = (rawLut[r0] * invDensity + lut[lo] * density) | 0;
      data[i + 1] = (rawLut[g0] * invDensity + lut[lo + 1] * density) | 0;
      data[i + 2] = (rawLut[b0] * invDensity + lut[lo + 2] * density) | 0;
    }
  }
}

/**
 * Full photographic color-grading pipeline supporting BOTH duotone cyanotype
 * AND true split-tone color film presets (preserving natural skin tones!).
 */
export function applyPhotoGradePixels(
  data: Uint8ClampedArray,
  presetId: PhotoPresetId,
  paletteId: PaletteId,
  colorDensity: number,
  exposure: number,
  contrast: number
): void {
  const preset = PHOTO_PRESETS.find((p) => p.id === presetId) ?? PHOTO_PRESETS[0];
  if (preset.kind === 'none') {
    if (exposure === 0 && contrast === 0) return;
    const expBias = clamp(exposure, -50, 50) * 1.4;
    const contrastFactor = Math.pow((contrast + 100) / 100, 1.38);
    const curve = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      curve[i] = Math.round(clamp((i + expBias - 128) * contrastFactor + 128, 0, 255));
    }
    for (let i = 0; i < data.length; i += 4) {
      data[i] = curve[data[i]];
      data[i + 1] = curve[data[i + 1]];
      data[i + 2] = curve[data[i + 2]];
    }
    return;
  }
  if (preset.kind === 'duotone') {
    applyToneAndDensityPixels(data, paletteId, colorDensity, exposure, contrast);
    return;
  }

  const density = clamp(colorDensity / 100, 0, 1);
  const sat = lerp(1, preset.saturation ?? 0.8, density);
  const lift = (preset.lift ?? 0) * density;
  const strength = (preset.tintStrength ?? 0.3) * density;
  const st = preset.shadowTint ?? { r: 20, g: 30, b: 50 };
  const ht = preset.highlightTint ?? { r: 255, g: 245, b: 235 };

  const expBias = clamp(exposure, -50, 50) * 1.4;
  const contrastFactor = Math.pow((contrast + 100) / 100, 1.38);

  const curve = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    const c = clamp((i + expBias - 128) * contrastFactor + 128, 0, 255);
    curve[i] = Math.round(clamp(lift + c * (1 - lift / 255), 0, 255));
  }

  for (let i = 0; i < data.length; i += 4) {
    const r = curve[data[i]];
    const g = curve[data[i + 1]];
    const b = curve[data[i + 2]];

    const lum = (r * 77 + g * 150 + b * 29) >> 8;
    const t = lum / 255;

    // Preserve natural skin warmth while shifting saturation
    const sr = lerp(lum, r, sat);
    const sg = lerp(lum, g, sat);
    const sb = lerp(lum, b, sat);

    // Split-tone blend: shadow tint in darks, highlight tint in brights
    const tr = lerp(st.r, ht.r, t);
    const tg = lerp(st.g, ht.g, t);
    const tb = lerp(st.b, ht.b, t);

    data[i] = clamp(Math.round(lerp(sr, tr, strength)), 0, 255);
    data[i + 1] = clamp(Math.round(lerp(sg, tg, strength)), 0, 255);
    data[i + 2] = clamp(Math.round(lerp(sb, tb, strength)), 0, 255);
  }
}
