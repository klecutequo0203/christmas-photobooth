import { PhotoSlotData } from '../types/photobooth';

/**
 * Generates painterly winter holiday sample photos client-side so anyone can try
 * the full Customize -> Print -> 3D Polish flow in a single click without uploading files.
 */
export function generateSampleWinterPhotos(count: number): PhotoSlotData[] {
  const scenes = [
    { bgA: '#e8d7ca', bgB: '#cfdceb', glowX: 0.3, glowY: 0.28, label: 'Snowy Window', tilt: -0.05 },
    { bgA: '#d9c6bc', bgB: '#eef3f9', glowX: 0.68, glowY: 0.24, label: 'Winter Evening', tilt: 0.06 },
    { bgA: '#e3d5ca', bgB: '#d6e3f0', glowX: 0.5, glowY: 0.22, label: 'Holiday Lights', tilt: -0.03 },
    { bgA: '#d8c8bf', bgB: '#e6edf6', glowX: 0.36, glowY: 0.32, label: 'Frost Morning', tilt: 0.04 },
    { bgA: '#e6d8cc', bgB: '#d0dced', glowX: 0.62, glowY: 0.26, label: 'Candlelight', tilt: -0.04 },
    { bgA: '#dfd0c4', bgB: '#e8eff8', glowX: 0.45, glowY: 0.25, label: 'Cozy Pine', tilt: 0.03 },
  ];

  return Array.from({ length: count }).map((_, i) => {
    const s = scenes[i % scenes.length];
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 520;
    const ctx = c.getContext('2d');
    if (ctx) {
      // Soft photographic background wash
      const grad = ctx.createLinearGradient(0, 0, 640, 520);
      grad.addColorStop(0, s.bgA);
      grad.addColorStop(1, s.bgB);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 520);

      // Soft window / bokeh glow
      const bokeh = ctx.createRadialGradient(
        640 * s.glowX,
        520 * s.glowY,
        16,
        640 * s.glowX,
        520 * s.glowY,
        290
      );
      bokeh.addColorStop(0, 'rgba(255,255,255,0.92)');
      bokeh.addColorStop(0.55, 'rgba(255,255,255,0.28)');
      bokeh.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bokeh;
      ctx.fillRect(0, 0, 640, 520);

      // Blurred pine / tree lights in background
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let b = 0; b < 9; b++) {
        const bx = ((b * 83 + i * 47) % 580) + 30;
        const by = ((b * 61 + i * 31) % 240) + 25;
        const br = 10 + (b % 4) * 9;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft pine bough framing top corners
      ctx.strokeStyle = 'rgba(34, 48, 72, 0.34)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 110);
      ctx.quadraticCurveTo(95, 72, 175, 18);
      ctx.stroke();
      for (let n = 0; n < 12; n++) {
        const t = n / 11;
        const px = 14 + t * 145;
        const py = 102 - t * 78;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 20, py + 24);
        ctx.moveTo(px, py);
        ctx.lineTo(px - 12, py - 24);
        ctx.stroke();
      }

      // Minimal stylized holiday scene (ornament & evergreen hills)
      ctx.fillStyle = 'rgba(30, 44, 70, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, 390);
      ctx.quadraticCurveTo(180, 320, 360, 378);
      ctx.quadraticCurveTo(500, 420, 640, 345);
      ctx.lineTo(640, 520);
      ctx.lineTo(0, 520);
      ctx.closePath();
      ctx.fill();

      // Pine trees silhouette
      const trees = [110 + i * 18, 225, 505 - i * 12];
      trees.forEach((tx, ti) => {
        const th = 120 + (ti % 2) * 55;
        const baseY = 415 - (ti % 2) * 18;
        ctx.fillStyle = `rgba(26, 42, 74, ${0.42 + ti * 0.14})`;
        ctx.beginPath();
        ctx.moveTo(tx, baseY - th);
        ctx.lineTo(tx - th * 0.34, baseY);
        ctx.lineTo(tx + th * 0.34, baseY);
        ctx.closePath();
        ctx.fill();
      });

      // Delicate hanging holiday bauble in foreground
      ctx.save();
      ctx.translate(335 + (i - 1.5) * 28, 0);
      ctx.rotate(s.tilt);
      ctx.strokeStyle = 'rgba(32, 46, 72, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 145);
      ctx.stroke();
      const ballGrad = ctx.createRadialGradient(-22, 200, 12, 0, 218, 86);
      ballGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      ballGrad.addColorStop(0.55, 'rgba(58, 78, 118, 0.72)');
      ballGrad.addColorStop(1, 'rgba(14, 30, 64, 0.9)');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(0, 218, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(20, 34, 62, 0.85)';
      ctx.fillRect(-16, 134, 32, 16);
      ctx.restore();

      // Gentle falling snow dots
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (let d = 0; d < 24; d++) {
        const dx = ((d * 67 + i * 29) % 620) + 10;
        const dy = ((d * 43 + i * 19) % 500) + 10;
        ctx.beginPath();
        ctx.arc(dx, dy, 2 + (d % 3) * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return {
      id: `sample-${i}-${Date.now()}`,
      dataUrl: c.toDataURL('image/png'),
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    };
  });
}
