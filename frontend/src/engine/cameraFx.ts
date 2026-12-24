export type CameraFxId =
  | 'canon-slr'
  | 'fujifilm'
  | 'digicam-ccd'
  | 'ig-paris'
  | 'ig-oslo'
  | 'ig-rio'
  | 'ig-la'
  | 'ig-tokyo'
  | 'ig-vintage'
  | 'natural';

export interface CameraFxProfile {
  id: CameraFxId;
  label: string;
  subtitle: string;
  badge: string;
  swatch: string;
  overlayCss: string;
}

export const CAMERA_FX_PROFILES: CameraFxProfile[] = [
  {
    id: 'canon-slr',
    label: 'Canon SLR',
    subtitle: 'Warm skin · auto light · f/1.8 glow',
    badge: 'CANON EOS · 50mm f/1.8',
    swatch: 'linear-gradient(135deg, #2b2422 0%, #c89d7c 55%, #fff2df 100%)',
    overlayCss:
      'radial-gradient(ellipse at 50% 42%, rgba(255, 240, 218, 0.14) 0%, rgba(255, 232, 200, 0.03) 48%, rgba(16, 12, 10, 0.18) 100%)',
  },
  {
    id: 'ig-paris',
    label: 'Paris',
    subtitle: 'IG beauty glow · creamy skin',
    badge: 'IG · PARIS',
    swatch: 'linear-gradient(135deg, #e8c9d0 0%, #f8e5e0 55%, #fff9f5 100%)',
    overlayCss:
      'radial-gradient(ellipse at 50% 40%, rgba(255, 244, 240, 0.22) 0%, rgba(255, 224, 228, 0.06) 56%, rgba(84, 62, 68, 0.10) 100%)',
  },
  {
    id: 'ig-oslo',
    label: 'Oslo',
    subtitle: 'Bright winter · airy daylight',
    badge: 'IG · OSLO',
    swatch: 'linear-gradient(135deg, #9ebee3 0%, #dbe9fa 55%, #ffffff 100%)',
    overlayCss:
      'radial-gradient(ellipse at 50% 38%, rgba(240, 248, 255, 0.18) 0%, rgba(210, 230, 255, 0.04) 60%, rgba(22, 40, 68, 0.10) 100%)',
  },
  {
    id: 'ig-rio',
    label: 'Rio',
    subtitle: 'Golden rose · vibrant sunset',
    badge: 'IG · RIO',
    swatch: 'linear-gradient(135deg, #cf4f68 0%, #f28c5c 52%, #ffe094 100%)',
    overlayCss:
      'radial-gradient(ellipse at 50% 42%, rgba(255, 222, 178, 0.16) 0%, rgba(235, 118, 128, 0.06) 60%, rgba(56, 18, 32, 0.16) 100%)',
  },
  {
    id: 'ig-la',
    label: 'L.A.',
    subtitle: 'Golden hour · warm film haze',
    badge: 'IG · LOS ANGELES',
    swatch: 'linear-gradient(135deg, #735036 0%, #e0a768 55%, #fff0c8 100%)',
    overlayCss:
      'radial-gradient(ellipse at 50% 36%, rgba(255, 224, 152, 0.20) 0%, rgba(210, 148, 72, 0.06) 58%, rgba(36, 22, 10, 0.22) 100%)',
  },
  {
    id: 'ig-tokyo',
    label: 'Tokyo',
    subtitle: 'Crisp editorial B&W mono',
    badge: 'IG · TOKYO',
    swatch: 'linear-gradient(135deg, #101216 0%, #6c727e 55%, #eef1f5 100%)',
    overlayCss:
      'radial-gradient(ellipse at 50% 45%, rgba(255, 255, 255, 0.08) 0%, rgba(0, 0, 0, 0) 58%, rgba(8, 10, 14, 0.28) 100%)',
  },
  {
    id: 'ig-vintage',
    label: 'Vintage',
    subtitle: 'Faded 90s Story film · grain',
    badge: 'IG · VINTAGE',
    swatch: 'linear-gradient(135deg, #4b3d30 0%, #a58f74 52%, #efe4cc 100%)',
    overlayCss:
      'radial-gradient(ellipse at 50% 46%, rgba(248, 232, 198, 0.12) 0%, rgba(82, 64, 42, 0.06) 58%, rgba(28, 20, 14, 0.28) 100%)',
  },
  {
    id: 'fujifilm',
    label: 'Fujifilm',
    subtitle: 'Classic film · matte shadows · fine grain',
    badge: 'FUJIFILM · PRO 400H',
    swatch: 'linear-gradient(135deg, #274239 0%, #7ea08d 52%, #f5efe2 100%)',
    overlayCss:
      'radial-gradient(ellipse at 50% 46%, rgba(242, 248, 238, 0.08) 0%, rgba(20, 36, 30, 0.06) 62%, rgba(14, 24, 20, 0.22) 100%)',
  },
  {
    id: 'digicam-ccd',
    label: 'Digicam',
    subtitle: 'Crisp flash · vivid 2000s CCD pop',
    badge: 'CCD · FLASH 2004',
    swatch: 'linear-gradient(135deg, #233044 0%, #7fa5d1 55%, #f4f9ff 100%)',
    overlayCss:
      'radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.16) 0%, rgba(235, 244, 255, 0.04) 44%, rgba(10, 14, 26, 0.30) 100%)',
  },
  {
    id: 'natural',
    label: 'Natural',
    subtitle: 'Original webcam · no FX',
    badge: 'RAW · WEBCAM',
    swatch: 'linear-gradient(135deg, #d7dde8 0%, #edf1f7 55%, #ffffff 100%)',
    overlayCss: '',
  },
];

export function getCameraFxProfile(id: CameraFxId): CameraFxProfile {
  return CAMERA_FX_PROFILES.find((p) => p.id === id) ?? CAMERA_FX_PROFILES[0];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function buildLiveVideoFilter(
  id: CameraFxId,
  exposureEv: number,
  bluePreview: boolean
): string {
  const evBright = Math.max(0.65, Math.min(1.45, 1 + exposureEv * 0.025));

  if (bluePreview) {
    return `brightness(${evBright.toFixed(2)}) grayscale(100%) sepia(100%) hue-rotate(190deg) saturate(310%) contrast(1.08)`;
  }

  switch (id) {
    case 'canon-slr':
      return `brightness(${(1.06 * evBright).toFixed(2)}) contrast(1.06) saturate(1.10) sepia(0.05)`;
    case 'ig-paris':
      return `brightness(${(1.10 * evBright).toFixed(2)}) contrast(0.95) saturate(0.92) sepia(0.06)`;
    case 'ig-oslo':
      return `brightness(${(1.12 * evBright).toFixed(2)}) contrast(1.04) saturate(0.96)`;
    case 'ig-rio':
      return `brightness(${(1.08 * evBright).toFixed(2)}) contrast(1.08) saturate(1.22) sepia(0.06)`;
    case 'ig-la':
      return `brightness(${(1.07 * evBright).toFixed(2)}) contrast(1.02) saturate(1.08) sepia(0.18)`;
    case 'ig-tokyo':
      return `grayscale(100%) brightness(${(1.04 * evBright).toFixed(2)}) contrast(1.20)`;
    case 'ig-vintage':
      return `brightness(${(1.04 * evBright).toFixed(2)}) contrast(0.92) saturate(0.78) sepia(0.24)`;
    case 'fujifilm':
      return `brightness(${(1.05 * evBright).toFixed(2)}) contrast(1.03) saturate(0.95) sepia(0.09) hue-rotate(-3deg)`;
    case 'digicam-ccd':
      return `brightness(${(1.10 * evBright).toFixed(2)}) contrast(1.12) saturate(1.14) hue-rotate(2deg)`;
    case 'natural':
      return exposureEv === 0 ? 'none' : `brightness(${evBright.toFixed(2)})`;
  }
}

function estimateAverageLuminance(data: Uint8ClampedArray): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 32) {
    sum += (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
    count += 1;
  }
  return count > 0 ? sum / count : 128;
}

function buildCurveLut(id: CameraFxId, exposureEv: number, avgLum: number): Uint8Array {
  const autoLift =
    id === 'natural' || id === 'ig-tokyo' ? 0 : clamp((115 - avgLum) * 0.35, 0, 18);
  const evShift = exposureEv * 2.4;
  const flashBoost =
    id === 'digicam-ccd'
      ? 8
      : id === 'ig-oslo'
      ? 10
      : id === 'ig-paris'
      ? 7
      : 0;
  const contrastGain =
    id === 'ig-tokyo'
      ? 1.22
      : id === 'digicam-ccd'
      ? 1.12
      : id === 'ig-rio'
      ? 1.08
      : id === 'canon-slr'
      ? 1.06
      : id === 'fujifilm' || id === 'ig-oslo'
      ? 1.03
      : id === 'ig-paris'
      ? 0.96
      : id === 'ig-vintage'
      ? 0.92
      : 1.0;
  const toeLift =
    id === 'ig-vintage'
      ? 16
      : id === 'ig-la'
      ? 10
      : id === 'fujifilm'
      ? 10
      : id === 'ig-paris'
      ? 8
      : id === 'canon-slr'
      ? 3
      : 0;

  const lut = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    let v = i + evShift + flashBoost;
    if (autoLift > 0) {
      const n = i / 255;
      v += autoLift * (1 - n) * (1 - n * 0.4);
    }
    const centered = (v - 128) * contrastGain + 128;
    let rolled = centered;
    if (rolled > 215) {
      const excess = rolled - 215;
      rolled = 215 + excess / (1 + excess / 55);
    }
    const lifted = toeLift + rolled * (1 - toeLift / 255);
    lut[i] = Math.round(clamp(lifted, 0, 255));
  }
  return lut;
}

export function applyCameraFxToPixels(
  data: Uint8ClampedArray,
  id: CameraFxId,
  exposureEv: number
): void {
  if (id === 'natural' && exposureEv === 0) return;

  const avgLum = estimateAverageLuminance(data);
  const lut = buildCurveLut(id, exposureEv, avgLum);
  const sat =
    id === 'ig-tokyo'
      ? 0
      : id === 'ig-rio'
      ? 1.22
      : id === 'digicam-ccd'
      ? 1.14
      : id === 'canon-slr'
      ? 1.10
      : id === 'ig-la'
      ? 1.08
      : id === 'ig-oslo'
      ? 0.96
      : id === 'fujifilm'
      ? 0.94
      : id === 'ig-paris'
      ? 0.92
      : id === 'ig-vintage'
      ? 0.78
      : 1.0;
  const grainAmp = id === 'ig-vintage' ? 7 : id === 'fujifilm' ? 5 : id === 'digicam-ccd' ? 3 : 0;

  let seed = 2004;
  for (let i = 0; i < data.length; i += 4) {
    let r = lut[data[i]];
    let g = lut[data[i + 1]];
    let b = lut[data[i + 2]];

    if (id !== 'natural') {
      const lum = (r * 77 + g * 150 + b * 29) >> 8;
      const t = lum / 255;

      r = lerp(lum, r, sat);
      g = lerp(lum, g, sat);
      b = lerp(lum, b, sat);

      if (id === 'canon-slr') {
        const mid = 4 * t * (1 - t);
        r += 6 * mid;
        g += 2 * mid;
        b -= 5 * mid;
      } else if (id === 'ig-paris') {
        r += 8 * t + 3;
        g += 3 * t + 2;
        b += 2 * t;
      } else if (id === 'ig-oslo') {
        r -= 2 * (1 - t);
        g += 3 * t;
        b += 7 * t + 2;
      } else if (id === 'ig-rio') {
        r += 10 * t + 4;
        g += 2 * t;
        b -= 6 * t;
      } else if (id === 'ig-la') {
        const sh = 1 - t;
        r += 4 * sh + 12 * t;
        g += 2 * sh + 6 * t;
        b += -4 * sh - 10 * t;
      } else if (id === 'ig-vintage') {
        const sh = 1 - t;
        r += 6 * sh + 10 * t;
        g += 6 * sh + 6 * t;
        b += -2 * sh - 12 * t;
      } else if (id === 'fujifilm') {
        const sh = 1 - t;
        r += -6 * sh + 6 * t;
        g += 3 * sh + 4 * t;
        b += 4 * sh - 5 * t;
      } else if (id === 'digicam-ccd') {
        r += 1 * t;
        g += 2 * t;
        b += 5 * t;
      }

      if (grainAmp > 0) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = ((seed >>> 24) / 127.5 - 1) * grainAmp;
        r += n;
        g += n;
        b += n;
      }
    }

    data[i] = clamp(Math.round(r), 0, 255);
    data[i + 1] = clamp(Math.round(g), 0, 255);
    data[i + 2] = clamp(Math.round(b), 0, 255);
  }
}

export function applyCameraFxToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  id: CameraFxId,
  exposureEv: number
): void {
  if (width <= 0 || height <= 0) return;
  if (id === 'natural' && exposureEv === 0) return;

  const imageData = ctx.getImageData(0, 0, width, height);
  applyCameraFxToPixels(imageData.data, id, exposureEv);
  ctx.putImageData(imageData, 0, 0);

  if (id === 'natural') return;

  // Optical portrait beauty bloom / halation pass
  if (id === 'canon-slr' || id === 'fujifilm' || id === 'ig-paris' || id === 'ig-la') {
    const smallW = Math.max(16, Math.round(width * 0.2));
    const smallH = Math.max(16, Math.round(height * 0.2));
    const small = document.createElement('canvas');
    small.width = smallW;
    small.height = smallH;
    const sctx = small.getContext('2d');
    if (sctx) {
      sctx.drawImage(ctx.canvas, 0, 0, smallW, smallH);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha =
        id === 'ig-paris' ? 0.22 : id === 'canon-slr' ? 0.14 : id === 'ig-la' ? 0.14 : 0.11;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, 0, 0, width, height);
      ctx.restore();
    }
  }

  // Digicam crisp center flash spotlight
  if (id === 'digicam-ccd') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.14;
    const flash = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      Math.min(width, height) * 0.04,
      width * 0.5,
      height * 0.42,
      Math.max(width, height) * 0.58
    );
    flash.addColorStop(0, 'rgba(255, 250, 240, 1)');
    flash.addColorStop(0.55, 'rgba(235, 244, 255, 0.35)');
    flash.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = flash;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Subtle optical lens vignette
  const vigAlpha =
    id === 'ig-tokyo' || id === 'ig-vintage'
      ? 0.26
      : id === 'digicam-ccd'
      ? 0.26
      : id === 'ig-la'
      ? 0.2
      : id === 'fujifilm'
      ? 0.16
      : id === 'ig-oslo' || id === 'ig-paris'
      ? 0.08
      : 0.14;
  ctx.save();
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.46,
    Math.min(width, height) * 0.34,
    width * 0.5,
    height * 0.46,
    Math.max(width, height) * 0.72
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, `rgba(12, 16, 22, ${vigAlpha})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
