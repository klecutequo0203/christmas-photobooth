import { BorderStyle } from '../types/photobooth';

export interface StampEdgeOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  style: BorderStyle;
  scallopRadius?: number;
}

/**
 * Computes uniformly spaced perforation hole centers padded cleanly away from
 * all 4 corners so every postage-stamp corner ends on a symmetric rounded tooth.
 */
export function computeScallopCenters(length: number, radius: number): number[] {
  const safeRadius = Math.max(5, radius);
  const cornerPad = safeRadius * 2.15;
  const usable = Math.max(safeRadius * 2, length - cornerPad * 2);
  const targetPitch = safeRadius * 2.7;
  const count = Math.max(3, Math.round(usable / targetPitch) + 1);
  const step = usable / Math.max(1, count - 1);
  const centers: number[] = [];
  for (let i = 0; i < count; i++) {
    centers.push(cornerPad + i * step);
  }
  return centers;
}

/**
 * Traces a straight rectangle or an authentic die-cut postage-stamp perimeter
 * with rounded outer corners and evenly perforated semicircular notches.
 */
export function traceFrameBorderPath(
  ctx: CanvasRenderingContext2D,
  options: StampEdgeOptions
): void {
  const { x, y, width, height, style } = options;
  ctx.beginPath();

  if (style === 'straight') {
    ctx.rect(x, y, width, height);
    ctx.closePath();
    return;
  }

  const r = options.scallopRadius ?? Math.max(8, Math.min(width, height) * 0.021);
  const cornerR = r * 0.45;
  const topCenters = computeScallopCenters(width, r);
  const sideCenters = computeScallopCenters(height, r);

  // Outer gently rounded stamp card perimeter
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, cornerR);
  } else {
    ctx.rect(x, y, width, height);
  }

  // Semicircular punch-out perforations along all 4 edges (evenodd rule cuts them out cleanly)
  for (const cx of topCenters) {
    ctx.moveTo(x + cx + r, y);
    ctx.arc(x + cx, y, r, 0, Math.PI, false);
    ctx.moveTo(x + cx + r, y + height);
    ctx.arc(x + cx, y + height, r, 0, Math.PI, true);
  }

  for (const cy of sideCenters) {
    ctx.moveTo(x, y + cy + r);
    ctx.arc(x, y + cy, r, Math.PI * 0.5, Math.PI * 1.5, true);
    ctx.moveTo(x + width, y + cy + r);
    ctx.arc(x + width, y + cy, r, Math.PI * 0.5, Math.PI * 1.5, false);
  }
}

/**
 * Adds subtle tactile paper-tooth highlight and embossed inner postage frame hairline.
 */
export function drawStampEdgeDetail(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
  isDarkFrame: boolean
): void {
  const r = Math.max(8, Math.min(width, height) * 0.021);
  ctx.save();

  // Subtle embossed inner hairline right inside the perforated tooth margin
  const inset = r + 7 * scale;
  ctx.strokeStyle = isDarkFrame
    ? 'rgba(235, 245, 255, 0.24)'
    : 'rgba(11, 47, 120, 0.14)';
  ctx.lineWidth = Math.max(0.8, 1.2 * scale);
  ctx.setLineDash([4 * scale, 3 * scale]);
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  ctx.setLineDash([]);

  // Soft outer rim light/shadow giving die-cut paper thickness
  ctx.strokeStyle = isDarkFrame
    ? 'rgba(255, 255, 255, 0.18)'
    : 'rgba(11, 47, 120, 0.12)';
  ctx.lineWidth = Math.max(1, 1.8 * scale);
  traceFrameBorderPath(ctx, { x: 0, y: 0, width, height, style: 'stamp', scallopRadius: r });
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws organic frosted corners, pine-frost fern fronds, and icy stardust haze.
 */
export function drawFrostOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frostAmount: number
): void {
  const intensity = Math.max(0, Math.min(1, frostAmount / 100));
  if (intensity <= 0.01) return;

  ctx.save();
  const outerR = Math.max(width, height) * 0.64;
  const grad = ctx.createRadialGradient(
    width / 2,
    height / 2,
    outerR * (0.46 - intensity * 0.16),
    width / 2,
    height / 2,
    outerR * 1.04
  );
  grad.addColorStop(0, 'rgba(240, 247, 255, 0)');
  grad.addColorStop(0.72, `rgba(224, 238, 255, ${0.18 * intensity})`);
  grad.addColorStop(1, `rgba(248, 252, 255, ${0.62 * intensity})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const anchors = [
    { cx: 0, cy: 0, baseAngle: Math.PI * 0.25, count: 14, spread: 1.38 },
    { cx: width, cy: 0, baseAngle: Math.PI * 0.75, count: 14, spread: 1.38 },
    { cx: 0, cy: height, baseAngle: -Math.PI * 0.25, count: 14, spread: 1.38 },
    { cx: width, cy: height, baseAngle: -Math.PI * 0.75, count: 14, spread: 1.38 },
  ];

  const reach = Math.min(width, height) * (0.2 + intensity * 0.22);
  ctx.lineCap = 'round';

  for (let c = 0; c < anchors.length; c++) {
    const a = anchors[c];
    const bloom = ctx.createRadialGradient(a.cx, a.cy, 0, a.cx, a.cy, reach * 0.9);
    bloom.addColorStop(0, `rgba(250, 253, 255, ${0.52 * intensity})`);
    bloom.addColorStop(0.55, `rgba(232, 242, 255, ${0.16 * intensity})`);
    bloom.addColorStop(1, 'rgba(250, 253, 255, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(a.cx, a.cy, reach * 0.9, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < a.count; i++) {
      const ratio = i / Math.max(1, a.count - 1);
      const angle = a.baseAngle + (ratio - 0.5) * a.spread;
      const hash = ((i * 53 + c * 29) % 100) / 100;
      const len = reach * (0.48 + hash * 0.62);
      const ex = a.cx + Math.cos(angle) * len;
      const ey = a.cy + Math.sin(angle) * len;

      ctx.strokeStyle = `rgba(248, 252, 255, ${(0.28 + hash * 0.28) * intensity})`;
      ctx.lineWidth = (1.1 + intensity * 1.1) * (width / 600);
      ctx.beginPath();
      ctx.moveTo(a.cx, a.cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      for (let b = 1; b <= 5; b++) {
        const t = 0.28 + (b / 5) * 0.62;
        const bx = a.cx + Math.cos(angle) * len * t;
        const by = a.cy + Math.sin(angle) * len * t;
        const blen = len * (0.19 - t * 0.06);
        ctx.lineWidth = 0.85 * (width / 600);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(angle + 0.58) * blen, by + Math.sin(angle + 0.58) * blen);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(angle - 0.58) * blen, by + Math.sin(angle - 0.58) * blen);
        ctx.stroke();
      }
    }
  }

  ctx.fillStyle = `rgba(255, 255, 255, ${0.6 * intensity})`;
  const unit = width / 600;
  for (let s = 0; s < 48; s++) {
    const sx = ((s * 97 + 31) % 1000) / 1000;
    const sy = ((s * 173 + 17) % 1000) / 1000;
    const edgeDist = Math.min(sx, 1 - sx, sy, 1 - sy);
    if (edgeDist > 0.28 && s % 3 !== 0) continue;
    const r = (1.1 + ((s * 19) % 10) * 0.16) * unit * (0.6 + intensity * 0.5);
    ctx.beginPath();
    ctx.arc(sx * width, sy * height, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
