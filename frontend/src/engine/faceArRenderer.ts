import { drawWhiteY2kStar } from './stickerPaths';

export type FaceArFilterId =
  | 'none'
  | 'santa-hat'
  | 'reindeer'
  | 'rosy-blush'
  | 'y2k-sparkles'
  | 'xmas-combo';

export interface FaceArFilterOption {
  id: FaceArFilterId;
  label: string;
  icon: string;
  swatch: string;
}

export const FACE_AR_FILTERS: FaceArFilterOption[] = [
  { id: 'none', label: 'Off', icon: '∅', swatch: 'linear-gradient(135deg, #e7edf5, #f9fbfe)' },
  { id: 'santa-hat', label: 'Santa', icon: '🎅', swatch: 'linear-gradient(135deg, #a61420, #e63946)' },
  { id: 'reindeer', label: 'Reindeer', icon: '🦌', swatch: 'linear-gradient(135deg, #5c3a21, #a86f42)' },
  { id: 'rosy-blush', label: 'Blush', icon: '🌸', swatch: 'linear-gradient(135deg, #f49bb4, #ffd6e2)' },
  { id: 'y2k-sparkles', label: 'Y2K', icon: '✦', swatch: 'linear-gradient(135deg, #3b6fd8, #dbe9ff)' },
  { id: 'xmas-combo', label: 'Holiday', icon: '🎄', swatch: 'linear-gradient(135deg, #1b5e3d, #e03c31)' },
];

export interface FaceLandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

export interface FacePose {
  centerX: number;
  centerY: number;
  faceWidth: number;
  faceHeight: number;
  rollRad: number;
  foreheadX: number;
  foreheadY: number;
  noseX: number;
  noseY: number;
  leftCheekX: number;
  leftCheekY: number;
  rightCheekX: number;
  rightCheekY: number;
}

export function extractFacePose(
  landmarks: FaceLandmarkPoint[],
  width: number,
  height: number
): FacePose | null {
  if (!landmarks || landmarks.length < 455 || width <= 0 || height <= 0) return null;

  const pt = (idx: number) => ({
    x: landmarks[idx].x * width,
    y: landmarks[idx].y * height,
  });

  const forehead = pt(10);
  const chin = pt(152);
  const leftTemple = pt(234);
  const rightTemple = pt(454);
  const nose = pt(1);
  const leftEye = pt(33);
  const rightEye = pt(263);
  const leftCheek = {
    x: (landmarks[116].x + landmarks[50].x) * 0.5 * width,
    y: (landmarks[116].y + landmarks[50].y) * 0.5 * height,
  };
  const rightCheek = {
    x: (landmarks[345].x + landmarks[280].x) * 0.5 * width,
    y: (landmarks[345].y + landmarks[280].y) * 0.5 * height,
  };

  const faceWidth = Math.hypot(rightTemple.x - leftTemple.x, rightTemple.y - leftTemple.y);
  const faceHeight = Math.hypot(chin.x - forehead.x, chin.y - forehead.y);
  if (faceWidth < 10 || faceHeight < 10) return null;

  const rollRad = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);

  return {
    centerX: (leftTemple.x + rightTemple.x) * 0.5,
    centerY: (forehead.y + chin.y) * 0.5,
    faceWidth,
    faceHeight,
    rollRad,
    foreheadX: forehead.x,
    foreheadY: forehead.y,
    noseX: nose.x,
    noseY: nose.y,
    leftCheekX: leftCheek.x,
    leftCheekY: leftCheek.y,
    rightCheekX: rightCheek.x,
    rightCheekY: rightCheek.y,
  };
}

function drawSantaHat(ctx: CanvasRenderingContext2D, pose: FacePose) {
  const w = pose.faceWidth;
  ctx.save();
  ctx.translate(pose.foreheadX, pose.foreheadY);
  ctx.rotate(pose.rollRad);

  // Plush curved crimson cone hat
  const brimY = -w * 0.04;
  const grad = ctx.createLinearGradient(-w * 0.55, brimY - w * 0.9, w * 0.55, brimY);
  grad.addColorStop(0, '#dc2626');
  grad.addColorStop(0.55, '#b91c1c');
  grad.addColorStop(1, '#7f1d1d');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.56, brimY);
  ctx.bezierCurveTo(-w * 0.42, brimY - w * 0.92, w * 0.34, brimY - w * 0.95, w * 0.72, brimY - w * 0.28);
  ctx.quadraticCurveTo(w * 0.56, brimY - w * 0.44, w * 0.44, brimY);
  ctx.closePath();
  ctx.fill();

  // Fluffy scalloped white fur brim band
  ctx.fillStyle = '#fcfdff';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
  ctx.shadowBlur = w * 0.06;
  ctx.shadowOffsetY = w * 0.02;
  const puffs = 7;
  for (let i = 0; i < puffs; i++) {
    const px = -w * 0.52 + (i / (puffs - 1)) * w * 1.04;
    const pr = w * (0.145 + (i % 2 === 0 ? 0.02 : 0));
    ctx.beginPath();
    ctx.arc(px, brimY, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // White pom-pom at tip
  ctx.beginPath();
  ctx.arc(w * 0.72, brimY - w * 0.26, w * 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawReindeer(ctx: CanvasRenderingContext2D, pose: FacePose) {
  const w = pose.faceWidth;

  // Soft pink winter cheeks
  drawRosyBlush(ctx, pose, 0.55);

  // Branching cocoa antlers above forehead
  ctx.save();
  ctx.translate(pose.foreheadX, pose.foreheadY);
  ctx.rotate(pose.rollRad);
  ctx.strokeStyle = '#6b4226';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const side of [-1, 1]) {
    const baseX = side * w * 0.28;
    const baseY = -w * 0.06;
    ctx.lineWidth = Math.max(4, w * 0.065);
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.quadraticCurveTo(baseX + side * w * 0.22, baseY - w * 0.34, baseX + side * w * 0.36, baseY - w * 0.72);
    ctx.stroke();

    ctx.lineWidth = Math.max(3, w * 0.048);
    ctx.beginPath();
    ctx.moveTo(baseX + side * w * 0.16, baseY - w * 0.3);
    ctx.lineTo(baseX + side * w * 0.04, baseY - w * 0.52);
    ctx.moveTo(baseX + side * w * 0.25, baseY - w * 0.48);
    ctx.lineTo(baseX + side * w * 0.46, baseY - w * 0.56);
    ctx.stroke();
  }
  ctx.restore();

  // Glossy Rudolph ruby-red nose glow
  const nr = w * 0.125;
  ctx.save();
  const glow = ctx.createRadialGradient(
    pose.noseX,
    pose.noseY,
    0,
    pose.noseX,
    pose.noseY,
    nr * 2.1
  );
  glow.addColorStop(0, 'rgba(255, 68, 68, 0.52)');
  glow.addColorStop(1, 'rgba(255, 68, 68, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pose.noseX, pose.noseY, nr * 2.1, 0, Math.PI * 2);
  ctx.fill();

  const noseGrad = ctx.createRadialGradient(
    pose.noseX - nr * 0.28,
    pose.noseY - nr * 0.28,
    nr * 0.1,
    pose.noseX,
    pose.noseY,
    nr
  );
  noseGrad.addColorStop(0, '#ff8f8f');
  noseGrad.addColorStop(0.42, '#dc2626');
  noseGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = noseGrad;
  ctx.beginPath();
  ctx.arc(pose.noseX, pose.noseY, nr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRosyBlush(ctx: CanvasRenderingContext2D, pose: FacePose, strength = 1) {
  const r = pose.faceWidth * 0.19;
  const cheeks = [
    { x: pose.leftCheekX, y: pose.leftCheekY },
    { x: pose.rightCheekX, y: pose.rightCheekY },
  ];

  ctx.save();
  for (const c of cheeks) {
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
    g.addColorStop(0, `rgba(255, 118, 152, ${(0.52 * strength).toFixed(2)})`);
    g.addColorStop(0.55, `rgba(255, 146, 174, ${(0.22 * strength).toFixed(2)})`);
    g.addColorStop(1, 'rgba(255, 146, 174, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft winter nose bridge blush
  const ng = ctx.createRadialGradient(pose.noseX, pose.noseY, 0, pose.noseX, pose.noseY, r * 0.55);
  ng.addColorStop(0, `rgba(255, 130, 158, ${(0.34 * strength).toFixed(2)})`);
  ng.addColorStop(1, 'rgba(255, 130, 158, 0)');
  ctx.fillStyle = ng;
  ctx.beginPath();
  ctx.arc(pose.noseX, pose.noseY, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawY2kSparkles(ctx: CanvasRenderingContext2D, pose: FacePose, timeMs: number) {
  const w = pose.faceWidth;
  const pulse = (offset: number) => 0.8 + 0.25 * Math.sin(timeMs * 0.005 + offset);

  drawWhiteY2kStar(
    ctx,
    pose.foreheadX - w * 0.44,
    pose.foreheadY - w * 0.14,
    w * 0.28 * pulse(0),
    0.05,
    -0.12
  );
  drawWhiteY2kStar(
    ctx,
    pose.foreheadX + w * 0.48,
    pose.foreheadY - w * 0.06,
    w * 0.22 * pulse(1.7),
    0.22,
    0.16
  );
  drawWhiteY2kStar(
    ctx,
    pose.leftCheekX - w * 0.16,
    pose.leftCheekY - w * 0.04,
    w * 0.16 * pulse(3.1),
    0.45,
    -0.08
  );
  drawWhiteY2kStar(
    ctx,
    pose.rightCheekX + w * 0.16,
    pose.rightCheekY + w * 0.02,
    w * 0.18 * pulse(4.2),
    0.72,
    0.12
  );
}

export function drawFaceArFilter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  faces: FaceLandmarkPoint[][],
  filterId: FaceArFilterId,
  timeMs = 0,
  mirrorX = false
): void {
  if (filterId === 'none' || !faces.length) return;

  for (const rawLandmarks of faces) {
    const landmarks = mirrorX
      ? rawLandmarks.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }))
      : rawLandmarks;
    const pose = extractFacePose(landmarks, width, height);
    if (!pose) continue;

    if (filterId === 'santa-hat') {
      drawSantaHat(ctx, pose);
    } else if (filterId === 'reindeer') {
      drawReindeer(ctx, pose);
    } else if (filterId === 'rosy-blush') {
      drawRosyBlush(ctx, pose, 1);
    } else if (filterId === 'y2k-sparkles') {
      drawY2kSparkles(ctx, pose, timeMs);
    } else if (filterId === 'xmas-combo') {
      drawRosyBlush(ctx, pose, 0.78);
      drawSantaHat(ctx, pose);
      drawY2kSparkles(ctx, pose, timeMs);
    }
  }
}
