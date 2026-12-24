import {
  BrushStroke,
  CaptionFont,
  CustomizeState,
  ExportSize,
  FrameTemplate,
  PhotoSlotData,
  PlacedSticker,
  StickerDef,
} from '../types/photobooth';
import {
  PALETTES,
  applyPhotoGradePixels,
  resolveFrameBackground,
  resolveOverlayInk,
} from './palettes';
import { applyIgFilterPixels } from './igFilters';
import { drawFrostOverlay, drawStampEdgeDetail, traceFrameBorderPath } from './stampMask';
import {
  Y2K_SPARKLE_STAR_URLS,
  drawStickerOnCanvas,
  drawWhiteY2kStar,
  preloadStickers,
} from './stickerPaths';

export interface RenderCompositionOptions {
  frame: FrameTemplate;
  photos: PhotoSlotData[];
  images: Map<string, HTMLImageElement>;
  customize: CustomizeState;
  stickers: PlacedSticker[];
  stickerCatalog: StickerDef[];
  strokes: BrushStroke[];
  selectedStickerUid?: string | null;
  useExportSize?: boolean;
  previewScale?: number;
}

const rawSlotCache = new Map<string, { canvas: HTMLCanvasElement; imageData: ImageData }>();
const toneSlotCache = new Map<string, HTMLCanvasElement>();
let paperGrainCanvas: HTMLCanvasElement | null = null;

export function clearRenderCaches(): void {
  rawSlotCache.clear();
  toneSlotCache.clear();
}

function getPaperGrainCanvas(): HTMLCanvasElement {
  if (paperGrainCanvas) return paperGrainCanvas;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(256, 256);
    const d = img.data;
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < 256; y++) {
      const rowWave = Math.sin(y * 0.27) * 7;
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 4;
        const n = 132 + rowWave + (rand() - 0.5) * 96;
        d[i] = Math.max(0, Math.min(255, n));
        d[i + 1] = Math.max(0, Math.min(255, n + 1));
        d[i + 2] = Math.max(0, Math.min(255, n + 5));
        d[i + 3] = 26 + rand() * 38;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  paperGrainCanvas = c;
  return c;
}

function getCroppedSlotData(
  slotId: string,
  photo: PhotoSlotData,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
): { canvas: HTMLCanvasElement; imageData: ImageData } {
  const key = [
    slotId,
    photo.id,
    photo.zoom.toFixed(2),
    photo.offsetX.toFixed(2),
    photo.offsetY.toFixed(2),
    targetW,
    targetH,
  ].join('|');

  const cached = rawSlotCache.get(key);
  if (cached) return cached;

  if (rawSlotCache.size > 12) {
    const firstKey = rawSlotCache.keys().next().value;
    if (firstKey) {
      const evicted = rawSlotCache.get(firstKey);
      if (evicted) {
        evicted.canvas.width = 0;
        evicted.canvas.height = 0;
      }
      rawSlotCache.delete(firstKey);
    }
  }

  const off = document.createElement('canvas');
  off.width = targetW;
  off.height = targetH;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas: off, imageData: new ImageData(1, 1) };

  const srcAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dstAspect = targetW / Math.max(1, targetH);
  let drawW = targetW;
  let drawH = targetH;
  if (srcAspect > dstAspect) {
    drawH = targetH;
    drawW = targetH * srcAspect;
  } else {
    drawW = targetW;
    drawH = targetW / srcAspect;
  }

  drawW *= Math.max(1, photo.zoom);
  drawH *= Math.max(1, photo.zoom);

  const maxShiftX = (drawW - targetW) / 2;
  const maxShiftY = (drawH - targetH) / 2;
  const dx = (targetW - drawW) / 2 + photo.offsetX * maxShiftX;
  const dy = (targetH - drawH) / 2 + photo.offsetY * maxShiftY;

  ctx.drawImage(img, dx, dy, drawW, drawH);
  const imageData = ctx.getImageData(0, 0, targetW, targetH);
  const entry = { canvas: off, imageData };
  rawSlotCache.set(key, entry);
  return entry;
}

function getToneMappedSlotCanvas(
  slotId: string,
  photo: PhotoSlotData,
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  customize: CustomizeState
): HTMLCanvasElement {
  const key = [
    slotId,
    photo.id,
    photo.zoom.toFixed(2),
    photo.offsetX.toFixed(2),
    photo.offsetY.toFixed(2),
    targetW,
    targetH,
    customize.photoPreset,
    customize.igFilter,
    customize.igFilterStrength,
    customize.paletteId,
    customize.colorDensity,
    customize.exposure,
    customize.contrast,
    customize.glow,
  ].join('|');

  const cached = toneSlotCache.get(key);
  if (cached) return cached;

  if (toneSlotCache.size > 18) {
    const firstKey = toneSlotCache.keys().next().value;
    if (firstKey) {
      const evicted = toneSlotCache.get(firstKey);
      if (evicted) {
        evicted.width = 0;
        evicted.height = 0;
      }
      toneSlotCache.delete(firstKey);
    }
  }

  const raw = getCroppedSlotData(slotId, photo, img, targetW, targetH);
  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const ctx = out.getContext('2d');
  if (!ctx) return out;

  const working = new Uint8ClampedArray(raw.imageData.data);
  applyPhotoGradePixels(
    working,
    customize.photoPreset,
    customize.paletteId,
    customize.colorDensity,
    customize.exposure,
    customize.contrast
  );
  if (customize.igFilter && customize.igFilter !== 'none' && customize.igFilterStrength > 0) {
    applyIgFilterPixels(working, customize.igFilter, customize.igFilterStrength);
  }
  ctx.putImageData(new ImageData(working, targetW, targetH), 0, 0);

  // Soft beauty bloom for Instagram Paris filter
  if (customize.igFilter === 'paris' && customize.igFilterStrength > 10) {
    const pAmt = Math.min(1, customize.igFilterStrength / 100);
    const small = document.createElement('canvas');
    small.width = Math.max(16, Math.round(targetW * 0.18));
    small.height = Math.max(16, Math.round(targetH * 0.18));
    const sctx = small.getContext('2d');
    if (sctx) {
      sctx.drawImage(out, 0, 0, small.width, small.height);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = pAmt * 0.24;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, 0, 0, targetW, targetH);
      ctx.restore();
    }
  }

  // Real dreamy Orton soft-focus bloom using a fast downscaled canvas pass
  if (customize.glow > 8) {
    const gAmt = Math.min(1, customize.glow / 100);
    const small = document.createElement('canvas');
    small.width = Math.max(16, Math.round(targetW * 0.16));
    small.height = Math.max(16, Math.round(targetH * 0.16));
    const sctx = small.getContext('2d');
    if (sctx) {
      sctx.drawImage(out, 0, 0, small.width, small.height);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = gAmt * 0.34;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, 0, 0, targetW, targetH);
      ctx.restore();
    }
  }

  // Subtle golden starlight dust inside Magical Star preset portraits
  if (customize.photoPreset === 'magical-star') {
    ctx.save();
    const s = targetW / 400;
    for (let k = 0; k < 14; k++) {
      const sx = ((k * 73 + 29) % 100) / 100;
      const sy = ((k * 137 + 13) % 100) / 100;
      const sr = (1.5 + (k % 3) * 1.4) * s;
      const glow = ctx.createRadialGradient(sx * targetW, sy * targetH, 0, sx * targetW, sy * targetH, sr * 4);
      glow.addColorStop(0, 'rgba(255, 244, 200, 0.92)');
      glow.addColorStop(0.5, 'rgba(255, 224, 150, 0.3)');
      glow.addColorStop(1, 'rgba(255, 224, 150, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx * targetW, sy * targetH, sr * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Festive Christmas Red & Gold perimeter fairy-light bokeh + warm crimson vignette
  if (customize.photoPreset === 'christmas-red-gold') {
    ctx.save();
    const s = targetW / 400;
    const edgeLights = [
      [0.08, 0.12], [0.22, 0.06], [0.78, 0.08], [0.92, 0.16], [0.94, 0.42],
      [0.9, 0.82], [0.76, 0.92], [0.22, 0.9], [0.08, 0.84], [0.06, 0.46],
    ];
    for (let k = 0; k < edgeLights.length; k++) {
      const [lx, ly] = edgeLights[k];
      const sr = (2.6 + (k % 3) * 1.8) * s;
      const bokeh = ctx.createRadialGradient(
        lx * targetW,
        ly * targetH,
        0,
        lx * targetW,
        ly * targetH,
        sr * 4.4
      );
      bokeh.addColorStop(0, 'rgba(255, 224, 118, 0.85)');
      bokeh.addColorStop(0.42, 'rgba(255, 196, 72, 0.24)');
      bokeh.addColorStop(1, 'rgba(255, 196, 72, 0)');
      ctx.fillStyle = bokeh;
      ctx.beginPath();
      ctx.arc(lx * targetW, ly * targetH, sr * 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
    const vig = ctx.createRadialGradient(
      targetW * 0.5,
      targetH * 0.5,
      Math.min(targetW, targetH) * 0.32,
      targetW * 0.5,
      targetH * 0.5,
      Math.max(targetW, targetH) * 0.78
    );
    vig.addColorStop(0, 'rgba(128, 12, 22, 0)');
    vig.addColorStop(1, 'rgba(128, 12, 22, 0.16)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.restore();
  }

  toneSlotCache.set(key, out);
  return out;
}

function drawRhinestoneGem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.45, '#e8d8e8');
  grad.addColorStop(0.78, '#b5bfd2');
  grad.addColorStop(1, '#7c8ba6');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Facet cross glint
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = Math.max(0.7, r * 0.18);
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, 0);
  ctx.lineTo(r * 0.55, 0);
  ctx.moveTo(0, -r * 0.55);
  ctx.lineTo(0, r * 0.55);
  ctx.stroke();
  ctx.restore();
}

/** Delicate gallery corner registration marks framing the Dreamy Booth hero portrait */
function drawEditorialCornerMarks(
  ctx: CanvasRenderingContext2D,
  slot: { x: number; y: number; width: number; height: number },
  scale: number,
  color: string
) {
  const pad = 16 * scale;
  const arm = 24 * scale;
  const x0 = slot.x * scale - pad;
  const y0 = slot.y * scale - pad;
  const x1 = (slot.x + slot.width) * scale + pad;
  const y1 = (slot.y + slot.height) * scale + pad;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, 1.5 * scale);
  ctx.beginPath();
  // Top-left
  ctx.moveTo(x0, y0 + arm); ctx.lineTo(x0, y0); ctx.lineTo(x0 + arm, y0);
  // Top-right
  ctx.moveTo(x1 - arm, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + arm);
  // Bottom-left
  ctx.moveTo(x0, y1 - arm); ctx.lineTo(x0, y1); ctx.lineTo(x0 + arm, y1);
  // Bottom-right
  ctx.moveTo(x1 - arm, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - arm);
  ctx.stroke();
  ctx.restore();
}

/** Ultra-fine ethereal shimmer pinpricks across the Dreamy left page (zero cartoon dots) */
function drawEtherealBokehSpecks(
  ctx: CanvasRenderingContext2D,
  splitX: number,
  outH: number,
  scale: number
) {
  ctx.save();
  for (let i = 0; i < 20; i++) {
    const px = (((i * 97 + 19) % 100) / 100) * splitX;
    const py = (((i * 151 + 31) % 100) / 100) * outH;
    const r = (2.5 + (i % 4) * 2.2) * scale;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r * 3.5);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Clean zero-overlap middle editorial ribbon band on the right 2x2 grid */
function drawDreamyEditorialRibbon(
  ctx: CanvasRenderingContext2D,
  scale: number,
  isDark: boolean,
  captionColor: string
) {
  const x = 708 * scale;
  const w = 720 * scale;
  const y = 466 * scale;
  const h = 108 * scale;

  ctx.save();
  ctx.fillStyle = isDark ? 'rgba(18, 22, 32, 0.96)' : 'rgba(252, 251, 252, 0.96)';
  ctx.fillRect(x, y, w, h);

  // Delicate top & bottom hairline rules
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(28, 44, 72, 0.16)';
  ctx.lineWidth = Math.max(0.8, 1.2 * scale);
  ctx.beginPath();
  ctx.moveTo(x + 28 * scale, y + 10 * scale);
  ctx.lineTo(x + w - 28 * scale, y + 10 * scale);
  ctx.moveTo(x + 28 * scale, y + h - 10 * scale);
  ctx.lineTo(x + w - 28 * scale, y + h - 10 * scale);
  ctx.stroke();

  // Refined Korean photobooth editorial masthead inside dedicated band
  ctx.fillStyle = captionColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `italic 600 ${Math.round(38 * scale)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText("kle's photobooth", x + w / 2, y + h * 0.42);

  ctx.globalAlpha = 0.65;
  ctx.font = `500 ${Math.round(12 * scale)}px "IBM Plex Mono", monospace`;
  ctx.fillText('WINTER EDITION · NO. 05', x + w / 2, y + h * 0.72);
  ctx.restore();
}

/** Draws the 6 reference-inspired frame backgrounds & perimeter accents */
function drawFrameStyleSurface(
  ctx: CanvasRenderingContext2D,
  frame: FrameTemplate,
  outW: number,
  outH: number,
  scale: number,
  customize: CustomizeState
) {
  const { frameStyle, paletteId, frameColorMode, colorDensity } = customize;

  // Special two-page Dreamy Booth spread layout base
  if (frame.id === 'dreamy-5') {
    const splitX = 700 * scale;
    const g = ctx.createRadialGradient(
      splitX * 0.5, outH * 0.44, outW * 0.05,
      splitX * 0.5, outH * 0.44, outH * 0.78
    );
    if (frameStyle === 'dark-gothic') {
      g.addColorStop(0, '#2b3242');
      g.addColorStop(1, '#10141e');
    } else if (customize.photoPreset === 'christmas-red-gold') {
      g.addColorStop(0, '#fff8ea');
      g.addColorStop(0.55, '#f5dec8');
      g.addColorStop(1, '#e8c4b2');
    } else if (frameStyle === 'dreamy-gem') {
      g.addColorStop(0, '#fdf5fa');
      g.addColorStop(1, '#e6dae8');
    } else {
      g.addColorStop(0, '#e8f0fa');
      g.addColorStop(0.55, '#c8d9ee');
      g.addColorStop(1, '#b6cbe4');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, splitX, outH);

    // Crisp white right-hand 2x2 grid backing
    ctx.fillStyle = '#fcfcfd';
    ctx.fillRect(splitX, 0, outW - splitX, outH);
    return;
  }

  if (frameStyle === 'white-stamp') {
    const g = ctx.createLinearGradient(0, 0, outW, outH);
    g.addColorStop(0, '#fcfbf6');
    g.addColorStop(0.55, '#f5f2ea');
    g.addColorStop(1, '#efece2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, outW, outH);
    return;
  }

  if (frameStyle === 'chrome') {
    const g = ctx.createLinearGradient(0, 0, outW, outH);
    g.addColorStop(0, '#f4f7fb');
    g.addColorStop(0.24, '#b8c4d9');
    g.addColorStop(0.48, '#f0f4fa');
    g.addColorStop(0.72, '#99a8c2');
    g.addColorStop(1, '#e6ecf5');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, outW, outH);

    // Subtle metallic brushed horizontal micro-bands
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let y = 0; y < outH; y += Math.max(6, Math.round(12 * scale))) {
      ctx.fillRect(0, y, outW, 1.5 * scale);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 2 * scale;
    ctx.strokeRect(10 * scale, 10 * scale, outW - 20 * scale, outH - 20 * scale);
    return;
  }

  if (frameStyle === 'icy-frost') {
    const g = ctx.createLinearGradient(0, 0, 0, outH);
    g.addColorStop(0, '#d8e6f8');
    g.addColorStop(0.5, '#edf3fc');
    g.addColorStop(1, '#c3d6ef');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, outW, outH);
    // Scattered luminous icy bokeh star-dust on border
    for (let i = 0; i < 18; i++) {
      const px = ((i * 83 + 17) % 100) / 100;
      const py = ((i * 131 + 23) % 100) / 100;
      drawWhiteY2kStar(
        ctx,
        px * outW,
        py * outH,
        (24 + (i % 4) * 10) * scale,
        i / 18,
        ((i % 5) - 2) * 0.12
      );
    }
    return;
  }

  if (frameStyle === 'dark-gothic') {
    const g = ctx.createLinearGradient(0, 0, outW, outH);
    g.addColorStop(0, '#1d222e');
    g.addColorStop(0.5, '#0b0e16');
    g.addColorStop(1, '#191f2c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, outW, outH);

    // Subtle film dust & silver light leaks along dark edges
    for (let i = 0; i < 22; i++) {
      const sx = ((i * 71 + 19) % 100) / 100;
      const sy = ((i * 113 + 7) % 100) / 100;
      ctx.fillStyle = `rgba(225, 236, 255, ${0.18 + (i % 4) * 0.1})`;
      ctx.beginPath();
      ctx.arc(sx * outW, sy * outH, (1.2 + (i % 3) * 1.1) * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate silver Y2K header tag
    ctx.fillStyle = 'rgba(235, 242, 255, 0.55)';
    ctx.font = `500 ${Math.round(12 * (outW / 600))}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText("KLE'S PHOTOBOOTH // 2000", outW / 2, 22 * scale);
    return;
  }

  if (frameStyle === 'dreamy-gem') {
    const g = ctx.createLinearGradient(0, 0, outW, outH);
    g.addColorStop(0, '#fff9fc');
    g.addColorStop(0.5, '#f4edf3');
    g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, outW, outH);

    // Tiny faceted metallic rhinestones dotted cleanly along the inner border perimeter
    const gemR = 6.5 * scale;
    frame.slots.forEach((slot) => {
      const sx = slot.x * scale;
      const sy = slot.y * scale;
      const sw = slot.width * scale;
      const sh = slot.height * scale;
      drawRhinestoneGem(ctx, sx, sy, gemR);
      drawRhinestoneGem(ctx, sx + sw, sy, gemR);
      drawRhinestoneGem(ctx, sx, sy + sh, gemR);
      drawRhinestoneGem(ctx, sx + sw, sy + sh, gemR);
    });
    return;
  }

  // Default: classic Prussian-blue cyanotype (modulated smoothly by Color Density)
  ctx.fillStyle = resolveFrameBackground(paletteId, frameColorMode, colorDensity);
  ctx.fillRect(0, 0, outW, outH);
  if (frameColorMode === 'white' || frameColorMode === 'frosted') {
    ctx.strokeStyle = 'rgba(11, 47, 120, 0.16)';
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.strokeRect(18 * scale, 18 * scale, outW - 36 * scale, outH - 36 * scale);
  }
}

/** Single default pure-white snow orbs + pure-white extracted Y2K star sparkles */
function drawBrushStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: BrushStroke[],
  frameWidth: number,
  frameHeight: number
) {
  ctx.save();
  const unitScale = frameWidth / 600;
  for (const stroke of strokes) {
    for (const pt of stroke.points) {
      const px = pt.x * frameWidth;
      const py = pt.y * frameHeight;
      const r = Math.max(2, (stroke.size * 0.22 + pt.sizeJitter * 6.0) * unitScale);

      if (stroke.mode === 'snow') {
        const orb = ctx.createRadialGradient(px, py, 0, px, py, r * 1.85);
        orb.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        orb.addColorStop(0.52, 'rgba(255, 255, 255, 0.62)');
        orb.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(px, py, r * 1.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawWhiteY2kStar(ctx, px, py, r * 5.2, pt.seed, (pt.sizeJitter - 0.5) * 0.45);
      }
    }
  }
  ctx.restore();
}

function getCaptionFontSpec(font: CaptionFont, frameWidth: number): string {
  const base = frameWidth / 600;
  switch (font) {
    case 'script':
      return `italic 600 ${Math.round(48 * base)}px "Cormorant Garamond", Georgia, serif`;
    case 'serif':
      return `600 ${Math.round(38 * base)}px "Cormorant Garamond", Georgia, serif`;
    case 'y2k':
      return `800 ${Math.round(30 * base)}px "Syne", sans-serif`;
    case 'mono':
      return `500 ${Math.round(24 * base)}px "IBM Plex Mono", monospace`;
  }
}

export function getExportDimensions(frame: FrameTemplate, exportSize: ExportSize) {
  if (exportSize === 'square') return { width: 1080, height: 1080 };
  if (exportSize === 'story') return { width: 1080, height: 1920 };
  return { width: frame.width, height: frame.height };
}

export function renderFrameToCanvas(
  frame: FrameTemplate,
  options: Omit<RenderCompositionOptions, 'frame'>
): HTMLCanvasElement {
  const scale = Math.max(0.35, Math.min(1, options.previewScale ?? 1));
  const outW = Math.round(frame.width * scale);
  const outH = Math.round(frame.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { customize, photos, images, stickers, stickerCatalog, strokes, selectedStickerUid } =
    options;
  const inkColor = resolveOverlayInk(
    customize.paletteId,
    customize.frameColorMode,
    customize.colorDensity,
    customize.frameStyle
  );

  ctx.save();
  traceFrameBorderPath(ctx, {
    x: 0,
    y: 0,
    width: outW,
    height: outH,
    style: customize.borderStyle,
  });
  ctx.clip('evenodd');

  // 5 reference-learned frame surfaces
  drawFrameStyleSurface(ctx, frame, outW, outH, scale, customize);

  // Draw each tone-mapped photo slot
  frame.slots.forEach((slot, idx) => {
    const sx = Math.round(slot.x * scale);
    const sy = Math.round(slot.y * scale);
    const sw = Math.round(slot.width * scale);
    const sh = Math.round(slot.height * scale);
    const photo = photos[idx];
    const img = photo ? images.get(photo.id) : undefined;
    if (photo && img && img.complete && img.naturalWidth > 0) {
      const toneCanvas = getToneMappedSlotCanvas(
        `${frame.id}-${idx}`,
        photo,
        img,
        sw,
        sh,
        customize
      );
      ctx.drawImage(toneCanvas, sx, sy);

      ctx.strokeStyle =
        customize.photoPreset === 'christmas-red-gold' && customize.frameStyle === 'cyanotype'
          ? 'rgba(255, 224, 128, 0.62)'
          : customize.frameStyle === 'dark-gothic'
          ? 'rgba(255,255,255,0.22)'
          : customize.frameStyle === 'dreamy-gem'
          ? 'rgba(220,205,220,0.45)'
          : 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = Math.max(0.75, 1.4 * scale);
      ctx.strokeRect(sx, sy, sw, sh);
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(sx, sy, sw, sh);
    }
  });

  // Dreamy Y2K glow / bloom
  if (customize.glow > 0) {
    const g = Math.min(1, customize.glow / 100);
    ctx.save();
    ctx.globalAlpha = g * 0.26;
    ctx.globalCompositeOperation = 'screen';
    const glowGrad = ctx.createRadialGradient(
      outW * 0.5,
      outH * 0.44,
      outW * 0.08,
      outW * 0.5,
      outH * 0.44,
      Math.max(outW, outH) * 0.62
    );
    if (customize.photoPreset === 'christmas-red-gold') {
      glowGrad.addColorStop(0, 'rgba(255, 232, 168, 0.92)');
      glowGrad.addColorStop(0.55, 'rgba(224, 88, 62, 0.24)');
      glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    } else {
      glowGrad.addColorStop(0, 'rgba(224, 240, 255, 0.96)');
      glowGrad.addColorStop(0.55, 'rgba(130, 180, 255, 0.34)');
      glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    }
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  // Frost vignette + ice fern corners
  drawFrostOverlay(ctx, outW, outH, customize.frost);

  // Grain texture
  if (customize.paper > 0) {
    const grain = getPaperGrainCanvas();
    const pattern = ctx.createPattern(grain, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.64, (customize.paper / 100) * 0.58);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, outW, outH);
      ctx.restore();
    }
  }

  // Pure-white snow & extracted Y2K star sparkle brush strokes
  drawBrushStrokes(ctx, strokes, outW, outH);

  // Extracted transparent PNG stickers
  for (const placed of stickers) {
    const def = stickerCatalog.find((s) => s.id === placed.stickerId);
    if (!def) continue;
    drawStickerOnCanvas(
      ctx,
      def,
      placed,
      outW,
      outH,
      inkColor,
      customize.stickerTint,
      placed.uid === selectedStickerUid
    );
  }

  // Bottom caption + optional retro camera date stamp
  const caption = customize.caption.trim();
  const showDate = customize.showDateStamp;
  const isDreamy = frame.id === 'dreamy-5';

  if (isDreamy) {
    const isDarkDreamy = customize.frameStyle === 'dark-gothic';
    const dreamyAccent = isDarkDreamy
      ? 'rgba(240, 245, 255, 0.52)'
      : customize.photoPreset === 'christmas-red-gold'
      ? 'rgba(148, 24, 34, 0.42)'
      : customize.photoPreset === 'lily-blush'
      ? 'rgba(138, 92, 112, 0.42)'
      : 'rgba(18, 46, 102, 0.36)';

    // Soft ethereal light specks (zero cartoon polka dots)
    drawEtherealBokehSpecks(ctx, 700 * scale, outH, scale);
    // Gallery corner registration marks framing the centered hero portrait
    drawEditorialCornerMarks(ctx, frame.slots[0], scale, dreamyAccent);
    // Subtle crisp hairline frame around hero portrait
    const s0 = frame.slots[0];
    ctx.save();
    ctx.strokeStyle = isDarkDreamy ? 'rgba(255,255,255,0.28)' : 'rgba(24, 38, 66, 0.48)';
    ctx.lineWidth = Math.max(1, 1.8 * scale);
    ctx.strokeRect(s0.x * scale, s0.y * scale, s0.width * scale, s0.height * scale);
    ctx.restore();

    // Clean dedicated middle editorial ribbon band — ZERO overlap over faces!
    const ribbonInk = isDarkDreamy
      ? '#f4f7ff'
      : customize.photoPreset === 'christmas-red-gold'
      ? '#8e1b24'
      : customize.photoPreset === 'lily-blush'
      ? '#7d4d63'
      : '#1c2c4d';
    drawDreamyEditorialRibbon(ctx, scale, isDarkDreamy, ribbonInk);
  }

  const captionX = isDreamy ? 350 * scale : outW / 2;
  const captionMaxW = isDreamy ? 420 * scale : outW - 64 * scale;
  const dreamyInk =
    isDreamy && customize.frameStyle !== 'dark-gothic' ? '#1c2b48' : inkColor;

  if (caption.length > 0) {
    ctx.save();
    ctx.fillStyle = dreamyInk;
    ctx.font = getCaptionFontSpec(customize.captionFont, isDreamy ? outW * 0.45 : outW);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const centerY = isDreamy
      ? (frame.footerY + frame.footerHeight * (showDate ? 0.28 : 0.46)) * scale
      : (frame.footerY + frame.footerHeight * (showDate ? 0.35 : 0.45)) * scale;
    ctx.fillText(caption, captionX, centerY, captionMaxW);
    ctx.restore();
  }

  if (showDate) {
    const now = new Date();
    const label = `REC // ${now.toLocaleString('en-US', { month: 'short' }).toUpperCase()} ${String(
      now.getDate()
    ).padStart(2, '0')} · ${now.getFullYear()}`;
    ctx.save();
    ctx.fillStyle = dreamyInk;
    ctx.globalAlpha = 0.7;
    ctx.font = `500 ${Math.round(13 * (isDreamy ? outW / 1200 : outW / 600))}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const dateY = (frame.footerY + frame.footerHeight * (isDreamy && caption ? 0.92 : caption ? 0.78 : 0.5)) * scale;
    ctx.fillText(label, captionX, dateY);
    ctx.restore();
  }

  if (customize.borderStyle === 'stamp') {
    const isDark =
      customize.frameStyle === 'cyanotype' || customize.frameStyle === 'dark-gothic';
    drawStampEdgeDetail(ctx, outW, outH, scale, isDark);
  }

  ctx.restore();
  return canvas;
}

export function renderExportCanvas(options: RenderCompositionOptions): HTMLCanvasElement {
  const { frame, customize, useExportSize = true } = options;
  const stripCanvas = renderFrameToCanvas(frame, { ...options, previewScale: 1 });

  if (!useExportSize || customize.exportSize === 'strip') {
    return stripCanvas;
  }

  const dims = getExportDimensions(frame, customize.exportSize);
  const out = document.createElement('canvas');
  out.width = dims.width;
  out.height = dims.height;
  const ctx = out.getContext('2d');
  if (!ctx) return stripCanvas;

  const palette = PALETTES[customize.paletteId];
  ctx.fillStyle = palette.backdropLight;
  ctx.fillRect(0, 0, dims.width, dims.height);

  drawWhiteY2kStar(ctx, dims.width * 0.14, dims.height * 0.16, 48, 0.05, -0.1);
  drawWhiteY2kStar(ctx, dims.width * 0.86, dims.height * 0.22, 40, 0.25, 0.12);
  drawWhiteY2kStar(ctx, dims.width * 0.16, dims.height * 0.82, 36, 0.55, -0.08);
  drawWhiteY2kStar(ctx, dims.width * 0.84, dims.height * 0.84, 52, 0.85, 0.1);

  const maxH = dims.height * 0.86;
  const maxW = dims.width * 0.84;
  const scale = Math.min(maxW / frame.width, maxH / frame.height);
  const dw = frame.width * scale;
  const dh = frame.height * scale;
  const dx = (dims.width - dw) / 2;
  const dy = (dims.height - dh) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(10, 32, 78, 0.24)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 22;
  ctx.drawImage(stripCanvas, dx, dy, dw, dh);
  ctx.restore();

  return out;
}

export async function exportCompositionToPngDataUrl(
  options: RenderCompositionOptions
): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }
  const usedUrls = options.stickers
    .map((s) => options.stickerCatalog.find((d) => d.id === s.stickerId)?.imageUrl)
    .filter((u): u is string => Boolean(u));
  await preloadStickers([...usedUrls, ...Y2K_SPARKLE_STAR_URLS]);
  const canvas = renderExportCanvas({
    ...options,
    selectedStickerUid: null,
    useExportSize: true,
  });
  return canvas.toDataURL('image/png');
}
