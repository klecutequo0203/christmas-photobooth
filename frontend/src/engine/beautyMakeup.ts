import { FaceLandmarkPoint } from './faceArRenderer';

export type BeautyPresetId =
  | 'none'
  | 'clean-skin'
  | 'sweet-blush'
  | 'winter-angel'
  | 'peachy-glam';

export interface BeautyLevels {
  smooth: number; // 0..100
  blush: number; // 0..100
  lip: number; // 0..100
  brighten: number; // 0..100
}

export interface BeautyPresetConfig {
  id: BeautyPresetId;
  label: string;
  subtitle: string;
  swatch: string;
  levels: BeautyLevels;
  blushColor: [number, number, number];
  lipColor: [number, number, number];
  eyeLift: number; // 0..1
}

export const BEAUTY_PRESETS: BeautyPresetConfig[] = [
  {
    id: 'none',
    label: 'Off',
    subtitle: 'No makeup',
    swatch: 'linear-gradient(135deg, #e7edf5, #f9fbfe)',
    levels: { smooth: 0, blush: 0, lip: 0, brighten: 0 },
    blushColor: [252, 114, 148],
    lipColor: [216, 78, 108],
    eyeLift: 0,
  },
  {
    id: 'clean-skin',
    label: 'Clean Skin',
    subtitle: 'Smooth · bright · natural balm',
    swatch: 'linear-gradient(135deg, #f3d9cd, #fff5f0)',
    levels: { smooth: 75, blush: 22, lip: 24, brighten: 55 },
    blushColor: [248, 142, 152],
    lipColor: [222, 112, 126],
    eyeLift: 0.25,
  },
  {
    id: 'sweet-blush',
    label: 'Sweet Blush',
    subtitle: 'Clean skin · rosy cheeks · tint',
    swatch: 'linear-gradient(135deg, #f69bb4, #ffe3eb)',
    levels: { smooth: 78, blush: 68, lip: 52, brighten: 60 },
    blushColor: [252, 114, 148],
    lipColor: [216, 78, 108],
    eyeLift: 0.45,
  },
  {
    id: 'winter-angel',
    label: 'Winter Angel',
    subtitle: 'Porcelain · cold-girl berry',
    swatch: 'linear-gradient(135deg, #df6e98, #f8e9f2)',
    levels: { smooth: 82, blush: 74, lip: 62, brighten: 72 },
    blushColor: [238, 92, 134],
    lipColor: [192, 54, 92],
    eyeLift: 0.55,
  },
  {
    id: 'peachy-glam',
    label: 'Peachy Glam',
    subtitle: 'Warm glow · coral blush & lip',
    swatch: 'linear-gradient(135deg, #f49576, #ffeadc)',
    levels: { smooth: 76, blush: 62, lip: 56, brighten: 52 },
    blushColor: [248, 132, 106],
    lipColor: [224, 96, 76],
    eyeLift: 0.5,
  },
];

export function getBeautyPreset(id: BeautyPresetId): BeautyPresetConfig {
  return BEAUTY_PRESETS.find((p) => p.id === id) ?? BEAUTY_PRESETS[0];
}

export function scaleBeautyLevels(levels: BeautyLevels, intensityPct: number): BeautyLevels {
  const k = Math.max(0, Math.min(1, intensityPct / 100));
  return {
    smooth: Math.round(levels.smooth * k),
    blush: Math.round(levels.blush * k),
    lip: Math.round(levels.lip * k),
    brighten: Math.round(levels.brighten * k),
  };
}

// Standard MediaPipe 478-landmark contours
export const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
  152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];
export const LEFT_EYE_INDICES = [
  33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7,
];
export const RIGHT_EYE_INDICES = [
  362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382,
];
export const LEFT_BROW_INDICES = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46];
export const RIGHT_BROW_INDICES = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276];
export const OUTER_LIP_INDICES = [
  61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185,
];
export const INNER_LIP_INDICES = [
  78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191,
];
export const UPPER_LASH_LEFT = [33, 246, 161, 160, 159, 158, 157, 173, 133];
export const UPPER_LASH_RIGHT = [362, 398, 384, 385, 386, 387, 388, 466, 263];

let blurBuf: HTMLCanvasElement | null = null;
let skinMaskBuf: HTMLCanvasElement | null = null;

function getOffscreenPair(width: number, height: number) {
  if (!blurBuf) blurBuf = document.createElement('canvas');
  if (!skinMaskBuf) skinMaskBuf = document.createElement('canvas');

  const bw = Math.max(16, Math.round(width * 0.1));
  const bh = Math.max(16, Math.round(height * 0.1));
  if (blurBuf.width !== bw || blurBuf.height !== bh) {
    blurBuf.width = bw;
    blurBuf.height = bh;
  }
  if (skinMaskBuf.width !== width || skinMaskBuf.height !== height) {
    skinMaskBuf.width = width;
    skinMaskBuf.height = height;
  }
  return { blurBuf, skinMaskBuf };
}

function traceContour(
  ctx: CanvasRenderingContext2D,
  landmarks: FaceLandmarkPoint[],
  indices: number[],
  width: number,
  height: number,
  close = true
) {
  if (indices.length === 0) return;
  ctx.moveTo(landmarks[indices[0]].x * width, landmarks[indices[0]].y * height);
  for (let i = 1; i < indices.length; i++) {
    const p = landmarks[indices[i]];
    ctx.lineTo(p.x * width, p.y * height);
  }
  if (close) ctx.closePath();
}

export function drawBeautyMakeup(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLCanvasElement,
  width: number,
  height: number,
  faces: FaceLandmarkPoint[][],
  presetId: BeautyPresetId,
  customLevels?: BeautyLevels,
  mirrorX = false
): void {
  if (presetId === 'none' || !faces.length || width <= 0 || height <= 0) return;

  const preset = getBeautyPreset(presetId);
  const levels = customLevels ?? preset.levels;
  const smoothAmt = Math.max(0, Math.min(1, levels.smooth / 100));
  const blushAmt = Math.max(0, Math.min(1, levels.blush / 100));
  const lipAmt = Math.max(0, Math.min(1, levels.lip / 100));
  const brightAmt = Math.max(0, Math.min(1, levels.brighten / 100));

  // Build soft downscaled source copy ONCE before mutating ctx (safe when source === ctx.canvas)
  let blurred: HTMLCanvasElement | null = null;
  let maskCanvas: HTMLCanvasElement | null = null;
  if (smoothAmt > 0) {
    const pair = getOffscreenPair(width, height);
    blurred = pair.blurBuf;
    maskCanvas = pair.skinMaskBuf;
    const bctx = blurred.getContext('2d');
    if (bctx) {
      bctx.clearRect(0, 0, blurred.width, blurred.height);
      bctx.imageSmoothingEnabled = true;
      bctx.save();
      if (mirrorX && source instanceof HTMLVideoElement) {
        bctx.translate(blurred.width, 0);
        bctx.scale(-1, 1);
      }
      bctx.drawImage(source, 0, 0, blurred.width, blurred.height);
      bctx.restore();
    }
  }

  for (const rawLandmarks of faces) {
    if (!rawLandmarks || rawLandmarks.length < 468) continue;
    const lm = mirrorX
      ? rawLandmarks.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }))
      : rawLandmarks;

    const faceWidth = Math.hypot(
      (lm[454].x - lm[234].x) * width,
      (lm[454].y - lm[234].y) * height
    );
    if (faceWidth < 12) continue;

    // 1) Landmark-masked Clean Skin Smoothing (eyes, brows & lips stay 100% sharp)
    if (smoothAmt > 0 && blurred && maskCanvas) {
      const mctx = maskCanvas.getContext('2d');
      if (mctx) {
        mctx.clearRect(0, 0, width, height);
        mctx.globalCompositeOperation = 'source-over';
        mctx.fillStyle = '#000000';
        mctx.beginPath();
        traceContour(mctx, lm, FACE_OVAL_INDICES, width, height, true);
        mctx.fill();

        // Punch out crisp feature areas
        mctx.globalCompositeOperation = 'destination-out';
        mctx.beginPath();
        traceContour(mctx, lm, LEFT_EYE_INDICES, width, height, true);
        traceContour(mctx, lm, RIGHT_EYE_INDICES, width, height, true);
        traceContour(mctx, lm, LEFT_BROW_INDICES, width, height, true);
        traceContour(mctx, lm, RIGHT_BROW_INDICES, width, height, true);
        traceContour(mctx, lm, OUTER_LIP_INDICES, width, height, true);
        mctx.fill();

        // Fill face skin mask with soft downscaled copy
        mctx.globalCompositeOperation = 'source-in';
        mctx.imageSmoothingEnabled = true;
        mctx.drawImage(blurred, 0, 0, width, height);
        mctx.globalCompositeOperation = 'source-over';

        ctx.save();
        ctx.globalAlpha = smoothAmt * 0.72;
        ctx.drawImage(maskCanvas, 0, 0, width, height);
        ctx.restore();
      }
    }

    // 2) Clean Skin Brightening & Under-Eye Concealer
    if (brightAmt > 0) {
      const cx = (lm[1].x + lm[168].x) * 0.5 * width;
      const cy = (lm[1].y + lm[168].y) * 0.5 * height;
      const fr = faceWidth * 0.62;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, fr);
      glow.addColorStop(0, `rgba(255, 248, 244, ${(brightAmt * 0.16).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255, 248, 244, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, fr, 0, Math.PI * 2);
      ctx.fill();

      // Gentle under-eye brightening concealer
      const underEyes = [
        { x: (lm[145].x + lm[118].x) * 0.5 * width, y: (lm[145].y + lm[118].y) * 0.5 * height },
        { x: (lm[374].x + lm[347].x) * 0.5 * width, y: (lm[374].y + lm[347].y) * 0.5 * height },
      ];
      const ur = faceWidth * 0.16;
      for (const ue of underEyes) {
        const ug = ctx.createRadialGradient(ue.x, ue.y, 0, ue.x, ue.y, ur);
        ug.addColorStop(0, `rgba(255, 248, 242, ${(brightAmt * 0.24).toFixed(3)})`);
        ug.addColorStop(1, 'rgba(255, 248, 242, 0)');
        ctx.fillStyle = ug;
        ctx.beginPath();
        ctx.arc(ue.x, ue.y, ur, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3) Soft Airbrushed Cheek & Nose-Bridge Blush
    if (blushAmt > 0) {
      const [br, bg, bb] = preset.blushColor;
      const cheeks = [
        {
          x: ((lm[116].x + lm[50].x + lm[118].x) / 3) * width,
          y: ((lm[116].y + lm[50].y + lm[118].y) / 3) * height,
          r: faceWidth * 0.22,
          a: blushAmt * 0.42,
        },
        {
          x: ((lm[345].x + lm[280].x + lm[347].x) / 3) * width,
          y: ((lm[345].y + lm[280].y + lm[347].y) / 3) * height,
          r: faceWidth * 0.22,
          a: blushAmt * 0.42,
        },
        // Subtle cute nose-bridge flush
        {
          x: lm[197].x * width,
          y: lm[197].y * height,
          r: faceWidth * 0.12,
          a: blushAmt * 0.22,
        },
      ];

      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      for (const c of cheeks) {
        const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
        g.addColorStop(0, `rgba(${br}, ${bg}, ${bb}, ${c.a.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(${br}, ${bg}, ${bb}, ${(c.a * 0.42).toFixed(3)})`);
        g.addColorStop(1, `rgba(${br}, ${bg}, ${bb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4) Natural Sheer Lip Tint + Gloss (teeth untouched via evenodd inner-lip cutout!)
    if (lipAmt > 0) {
      const [lr, lg, lb] = preset.lipColor;
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgba(${lr}, ${lg}, ${lb}, ${(lipAmt * 0.62).toFixed(3)})`;
      ctx.beginPath();
      traceContour(ctx, lm, OUTER_LIP_INDICES, width, height, true);
      traceContour(ctx, lm, INNER_LIP_INDICES, width, height, true);
      ctx.fill('evenodd');

      // Soft lower-lip dewy gloss highlight
      ctx.globalCompositeOperation = 'screen';
      const gx = ((lm[14].x + lm[17].x) * 0.5) * width;
      const gy = ((lm[14].y + lm[17].y) * 0.5) * height;
      const gr = faceWidth * 0.08;
      const gloss = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      gloss.addColorStop(0, `rgba(255, 255, 255, ${(lipAmt * 0.45).toFixed(3)})`);
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gloss;
      ctx.beginPath();
      ctx.ellipse(gx, gy, gr * 1.15, gr * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5) Subtle Upper Lash-Line Definition & Inner-Corner Eye Shimmer
    if (preset.eyeLift > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(38, 24, 22, ${(preset.eyeLift * 0.48).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.2, faceWidth * 0.012);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      traceContour(ctx, lm, UPPER_LASH_LEFT, width, height, false);
      ctx.stroke();
      ctx.beginPath();
      traceContour(ctx, lm, UPPER_LASH_RIGHT, width, height, false);
      ctx.stroke();

      // Tiny luminous pearl shimmer at inner eye corners & nose tip
      ctx.globalCompositeOperation = 'screen';
      const spots = [
        { x: lm[133].x * width, y: lm[133].y * height, r: faceWidth * 0.028, a: preset.eyeLift * 0.55 },
        { x: lm[362].x * width, y: lm[362].y * height, r: faceWidth * 0.028, a: preset.eyeLift * 0.55 },
        { x: lm[4].x * width, y: lm[4].y * height, r: faceWidth * 0.042, a: preset.eyeLift * 0.28 },
      ];
      for (const sp of spots) {
        const sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r);
        sg.addColorStop(0, `rgba(255, 252, 248, ${sp.a.toFixed(2)})`);
        sg.addColorStop(1, 'rgba(255, 252, 248, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
