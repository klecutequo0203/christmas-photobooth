export type IgFilterId =
  | 'none'
  | 'clarendon'
  | 'gingham'
  | 'juno'
  | 'lark'
  | 'valencia'
  | 'lofi'
  | 'moon'
  | 'paris';

export interface IgFilterConfig {
  id: IgFilterId;
  label: string;
  previewCss: string;
  contrast: number;
  brightness: number;
  saturation: number;
  lift: number;
  shadowTint: { r: number; g: number; b: number };
  highlightTint: { r: number; g: number; b: number };
  tintStrength: number;
  bloomAlpha?: number;
}

export const IG_FILTERS: IgFilterConfig[] = [
  {
    id: 'none',
    label: 'Normal',
    previewCss: 'none',
    contrast: 1,
    brightness: 0,
    saturation: 1,
    lift: 0,
    shadowTint: { r: 0, g: 0, b: 0 },
    highlightTint: { r: 255, g: 255, b: 255 },
    tintStrength: 0,
  },
  {
    id: 'clarendon',
    label: 'Clarendon',
    previewCss: 'contrast(1.2) saturate(1.25)',
    contrast: 1.18,
    brightness: 6,
    saturation: 1.24,
    lift: 0,
    shadowTint: { r: 16, g: 48, b: 78 },
    highlightTint: { r: 255, g: 244, b: 222 },
    tintStrength: 0.16,
  },
  {
    id: 'gingham',
    label: 'Gingham',
    previewCss: 'brightness(1.06) hue-rotate(-8deg) saturate(0.84)',
    contrast: 0.94,
    brightness: 10,
    saturation: 0.82,
    lift: 22,
    shadowTint: { r: 92, g: 76, b: 102 },
    highlightTint: { r: 255, g: 240, b: 230 },
    tintStrength: 0.22,
  },
  {
    id: 'juno',
    label: 'Juno',
    previewCss: 'contrast(1.16) saturate(1.38) sepia(0.1)',
    contrast: 1.14,
    brightness: 6,
    saturation: 1.32,
    lift: 2,
    shadowTint: { r: 14, g: 44, b: 54 },
    highlightTint: { r: 255, g: 230, b: 182 },
    tintStrength: 0.22,
  },
  {
    id: 'lark',
    label: 'Lark',
    previewCss: 'brightness(1.08) contrast(0.95) saturate(1.15)',
    contrast: 0.96,
    brightness: 14,
    saturation: 1.12,
    lift: 8,
    shadowTint: { r: 24, g: 42, b: 56 },
    highlightTint: { r: 244, g: 252, b: 248 },
    tintStrength: 0.18,
  },
  {
    id: 'valencia',
    label: 'Valencia',
    previewCss: 'sepia(0.18) brightness(1.08) contrast(1.05)',
    contrast: 1.06,
    brightness: 10,
    saturation: 1.05,
    lift: 10,
    shadowTint: { r: 58, g: 38, b: 22 },
    highlightTint: { r: 255, g: 228, b: 170 },
    tintStrength: 0.28,
  },
  {
    id: 'lofi',
    label: 'Lo-Fi',
    previewCss: 'contrast(1.35) saturate(1.25)',
    contrast: 1.32,
    brightness: -4,
    saturation: 1.28,
    lift: 0,
    shadowTint: { r: 12, g: 16, b: 24 },
    highlightTint: { r: 255, g: 246, b: 228 },
    tintStrength: 0.14,
  },
  {
    id: 'moon',
    label: 'Moon',
    previewCss: 'grayscale(100%) contrast(1.1) brightness(1.08)',
    contrast: 1.12,
    brightness: 10,
    saturation: 0,
    lift: 16,
    shadowTint: { r: 0, g: 0, b: 0 },
    highlightTint: { r: 255, g: 255, b: 255 },
    tintStrength: 0,
  },
  {
    id: 'paris',
    label: 'Paris',
    previewCss: 'brightness(1.1) contrast(0.94) saturate(0.92) sepia(0.08)',
    contrast: 0.94,
    brightness: 12,
    saturation: 0.9,
    lift: 12,
    shadowTint: { r: 84, g: 64, b: 74 },
    highlightTint: { r: 255, g: 240, b: 238 },
    tintStrength: 0.24,
    bloomAlpha: 0.24,
  },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function applyIgFilterPixels(
  data: Uint8ClampedArray,
  filterId: IgFilterId,
  strength: number
): void {
  if (filterId === 'none' || strength <= 0) return;
  const cfg = IG_FILTERS.find((f) => f.id === filterId);
  if (!cfg || cfg.id === 'none') return;

  const amt = clamp(strength / 100, 0, 1);
  const contrast = lerp(1, cfg.contrast, amt);
  const brightness = cfg.brightness * amt;
  const sat = lerp(1, cfg.saturation, amt);
  const lift = cfg.lift * amt;
  const tintStrength = cfg.tintStrength * amt;

  const curve = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    const c = clamp((i + brightness - 128) * contrast + 128, 0, 255);
    curve[i] = Math.round(clamp(lift + c * (1 - lift / 255), 0, 255));
  }

  for (let i = 0; i < data.length; i += 4) {
    const r0 = curve[data[i]];
    const g0 = curve[data[i + 1]];
    const b0 = curve[data[i + 2]];

    const lum = (r0 * 77 + g0 * 150 + b0 * 29) >> 8;
    const t = lum / 255;

    let r = lerp(lum, r0, sat);
    let g = lerp(lum, g0, sat);
    let b = lerp(lum, b0, sat);

    if (tintStrength > 0) {
      const tr = lerp(cfg.shadowTint.r, cfg.highlightTint.r, t);
      const tg = lerp(cfg.shadowTint.g, cfg.highlightTint.g, t);
      const tb = lerp(cfg.shadowTint.b, cfg.highlightTint.b, t);
      r = lerp(r, tr, tintStrength);
      g = lerp(g, tg, tintStrength);
      b = lerp(b, tb, tintStrength);
    }

    data[i] = clamp(Math.round(r), 0, 255);
    data[i + 1] = clamp(Math.round(g), 0, 255);
    data[i + 2] = clamp(Math.round(b), 0, 255);
  }
}
