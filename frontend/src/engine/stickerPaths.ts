import { PlacedSticker, StickerDef, StickerTint } from '../types/photobooth';

const imageCache = new Map<string, HTMLImageElement>();
const tintCache = new Map<string, HTMLCanvasElement>();
const whiteSpriteCache = new Map<string, HTMLCanvasElement>();
const loadingUrls = new Set<string>();
const loadListeners = new Set<() => void>();

export const Y2K_SPARKLE_STAR_URLS = [
  '/api/assets/stickers/y2k-halftone-sparkle.png',
  '/api/assets/stickers/y2k-halftone-star.png',
  '/api/assets/stickers/y2k-cyber-04.png',
  '/api/assets/stickers/y2k-cyber-06.png',
  '/api/assets/stickers/y2k-cyber-13.png',
  '/api/assets/stickers/y2k-cyber-20.png',
] as const;

export function pickY2kSparkleUrl(seed: number): string {
  const idx =
    Math.floor(Math.abs(seed) * Y2K_SPARKLE_STAR_URLS.length) %
    Y2K_SPARKLE_STAR_URLS.length;
  return Y2K_SPARKLE_STAR_URLS[idx];
}

function getPureWhiteSprite(url: string): HTMLCanvasElement | null {
  const cached = whiteSpriteCache.get(url);
  if (cached) return cached;

  const img = getStickerImage(url);
  if (!img) return null;

  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-over';
  whiteSpriteCache.set(url, c);
  return c;
}

export function drawWhiteY2kStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  diameter: number,
  seed: number,
  rotation = 0
): void {
  const url = pickY2kSparkleUrl(seed);
  const sprite = getPureWhiteSprite(url);

  ctx.save();
  ctx.translate(x, y);
  if (rotation) ctx.rotate(rotation);

  if (sprite) {
    const ratio = sprite.width / Math.max(1, sprite.height);
    const drawW = ratio >= 1 ? diameter : diameter * ratio;
    const drawH = ratio >= 1 ? diameter / ratio : diameter;
    ctx.shadowColor = 'rgba(255, 255, 255, 0.72)';
    ctx.shadowBlur = Math.max(2, diameter * 0.14);
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
  } else {
    const r = diameter * 0.5;
    const waist = r * 0.1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(waist, -waist, r, 0);
    ctx.quadraticCurveTo(waist, waist, 0, r);
    ctx.quadraticCurveTo(-waist, waist, -r, 0);
    ctx.quadraticCurveTo(-waist, -waist, 0, -r);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function subscribeStickerLoads(listener: () => void): () => void {
  loadListeners.add(listener);
  return () => {
    loadListeners.delete(listener);
  };
}

export function getStickerImage(url: string): HTMLImageElement | null {
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  if (!loadingUrls.has(url) && typeof Image !== 'undefined') {
    loadingUrls.add(url);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(url, img);
      loadingUrls.delete(url);
      loadListeners.forEach((fn) => fn());
    };
    img.onerror = () => {
      loadingUrls.delete(url);
    };
    img.src = url;
  }
  return null;
}

export async function preloadStickers(urls: string[]): Promise<void> {
  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const existing = imageCache.get(url);
          if (existing && existing.complete && existing.naturalWidth > 0) {
            resolve();
            return;
          }
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            imageCache.set(url, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  );
}

function getTintedCanvas(
  stickerDef: StickerDef,
  img: HTMLImageElement,
  tint: Exclude<StickerTint, 'auto'>,
  fallbackInk: string
): HTMLCanvasElement {
  const key = `${stickerDef.id}|${tint}|${fallbackInk}`;
  const cached = tintCache.get(key);
  if (cached) return cached;

  if (tintCache.size > 120) {
    const first = tintCache.keys().next().value;
    if (first) tintCache.delete(first);
  }

  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';

  if (tint === 'chrome') {
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, '#b8c6de');
    grad.addColorStop(0.52, '#f5f9ff');
    grad.addColorStop(0.76, '#8496b8');
    grad.addColorStop(1, '#eef3fc');
    ctx.fillStyle = grad;
  } else if (tint === 'white') {
    ctx.fillStyle = '#f8fbff';
  } else if (tint === 'ice') {
    ctx.fillStyle = '#bfe0ff';
  } else if (tint === 'black') {
    ctx.fillStyle = '#0f172a';
  } else {
    ctx.fillStyle = fallbackInk;
  }

  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-over';
  tintCache.set(key, c);
  return c;
}

export function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  stickerDef: StickerDef,
  placed: PlacedSticker,
  frameWidth: number,
  frameHeight: number,
  autoInkColor: string,
  stickerTint: StickerTint,
  isSelected = false
): void {
  const img = getStickerImage(stickerDef.imageUrl);
  const targetMax = placed.scale * frameWidth;
  const ratio = stickerDef.aspectRatio || 1;
  const drawW = ratio >= 1 ? targetMax : targetMax * ratio;
  const drawH = ratio >= 1 ? targetMax / ratio : targetMax;
  const cx = placed.x * frameWidth;
  const cy = placed.y * frameHeight;

  if (img) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(placed.rotation);

    if (stickerDef.tintable) {
      const effectiveTint =
        stickerTint === 'auto'
          ? autoInkColor.toLowerCase().startsWith('#f')
            ? 'white'
            : 'black'
          : stickerTint;
      const tinted = getTintedCanvas(stickerDef, img, effectiveTint, autoInkColor);
      ctx.shadowColor =
        effectiveTint === 'black'
          ? 'rgba(255, 255, 255, 0.35)'
          : 'rgba(180, 220, 255, 0.45)';
      ctx.shadowBlur = effectiveTint === 'chrome' ? 10 : 6;
      ctx.drawImage(tinted, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      ctx.shadowColor = 'rgba(12, 24, 52, 0.28)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    }

    ctx.restore();
  }

  if (isSelected) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(placed.rotation);
    const hw = drawW / 2 + 6;
    const hh = drawH / 2 + 6;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
    ctx.setLineDash([]);
    ctx.fillStyle = '#0b2f78';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hw, hh, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
