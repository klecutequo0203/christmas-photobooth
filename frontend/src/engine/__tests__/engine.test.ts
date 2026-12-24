import { describe, expect, it } from 'vitest';
import {
  FRAME_STYLES,
  PHOTO_PRESETS,
  applyPhotoGradePixels,
  applyToneAndDensityPixels,
  buildToneLut,
  resolveFrameBackground,
  resolveOverlayInk,
} from '../palettes';
import { computeScallopCenters } from '../stampMask';
import { computeTiltPolishTarget } from '../../hooks/useTiltPolish';
import { getExportDimensions } from '../renderer';
import { Y2K_SPARKLE_STAR_URLS, pickY2kSparkleUrl } from '../stickerPaths';
import {
  CAMERA_FX_PROFILES,
  applyCameraFxToPixels,
  buildLiveVideoFilter,
} from '../cameraFx';
import { IG_FILTERS, applyIgFilterPixels } from '../igFilters';
import { FACE_AR_FILTERS, extractFacePose } from '../faceArRenderer';
import {
  BEAUTY_PRESETS,
  FACE_OVAL_INDICES,
  INNER_LIP_INDICES,
  LEFT_BROW_INDICES,
  LEFT_EYE_INDICES,
  OUTER_LIP_INDICES,
  RIGHT_BROW_INDICES,
  RIGHT_EYE_INDICES,
  UPPER_LASH_LEFT,
  UPPER_LASH_RIGHT,
  getBeautyPreset,
  scaleBeautyLevels,
} from '../beautyMakeup';
import { FALLBACK_FRAMES } from '../../api/fallbackCatalog';

describe('palettes, LUT & 8 film presets', () => {
  it('darkens theme frame background as colorDensity increases', () => {
    const low = resolveFrameBackground('winter-blue', 'theme', 0);
    const high = resolveFrameBackground('winter-blue', 'theme', 100);
    expect(low).not.toEqual(high);
    expect(low).toContain('rgb(198, 215, 242)');
    expect(high).toContain('rgb(9, 43, 118)');
  });

  it('switches overlay ink contrast automatically for light vs dark frames', () => {
    expect(resolveOverlayInk('winter-blue', 'theme', 90)).toBe('#f7faff');
    expect(resolveOverlayInk('winter-blue', 'theme', 10)).toBe('rgb(9, 43, 118)');
    expect(resolveOverlayInk('winter-blue', 'white', 90)).toBe('rgb(9, 43, 118)');
  });

  it('builds a 256-entry cyanotype RGB LUT with blue shadows', () => {
    const lut = buildToneLut('winter-blue', 0, 0);
    expect(lut.length).toBe(256 * 3);
    expect(lut[2]).toBeGreaterThan(lut[0]);
    expect(lut[255 * 3]).toBeGreaterThan(225);
    expect(lut[255 * 3 + 2]).toBeGreaterThan(240);
  });

  it('maps grayscale pixel buffer toward Prussian blue at 100% density', () => {
    const pixels = new Uint8ClampedArray([128, 128, 128, 255, 20, 20, 20, 255]);
    applyToneAndDensityPixels(pixels, 'winter-blue', 100, 0, 0);
    expect(pixels[2]).toBeGreaterThan(pixels[0]);
    expect(pixels[6]).toBeGreaterThan(pixels[4]);
    expect(pixels[3]).toBe(255);
  });

  it('preserves neutral grayscale at 0% density', () => {
    const pixels = new Uint8ClampedArray([120, 120, 120, 255]);
    applyToneAndDensityPixels(pixels, 'winter-blue', 0, 0, 0);
    expect(pixels[0]).toBe(pixels[1]);
    expect(pixels[1]).toBe(pixels[2]);
  });

  it('exposes Original (no FX) + 9 curated photo presets including Christmas Red & Gold', () => {
    expect(PHOTO_PRESETS.length).toBe(10);
    const ids = PHOTO_PRESETS.map((p) => p.id);
    expect(ids).toContain('original');
    expect(ids).toContain('cyanotype');
    expect(ids).toContain('christmas-red-gold');
    expect(ids).toContain('lily-blush');
    expect(ids).toContain('magical-star');
    expect(ids).toContain('digicam-00');
    expect(ids).toContain('flash-noir');
    expect(ids).toContain('icy-angel');
  });

  it('keeps pixels completely untouched in Original preset even at 100% density', () => {
    const px = new Uint8ClampedArray([188, 134, 92, 255, 42, 110, 175, 255]);
    const before = Array.from(px);
    applyPhotoGradePixels(px, 'original', 'winter-blue', 100, 0, 0);
    expect(Array.from(px)).toEqual(before);
  });

  it('applies red shadows and golden-yellow highlights in Christmas preset', () => {
    const xmasShadow = new Uint8ClampedArray([20, 20, 20, 255]);
    applyPhotoGradePixels(xmasShadow, 'christmas-red-gold', 'crimson-pine', 100, 0, 0);
    expect(xmasShadow[0]).toBeGreaterThan(xmasShadow[2]);

    const xmasHighlight = new Uint8ClampedArray([230, 230, 230, 255]);
    applyPhotoGradePixels(xmasHighlight, 'christmas-red-gold', 'crimson-pine', 100, 0, 0);
    expect(xmasHighlight[0]).toBeGreaterThanOrEqual(xmasHighlight[1]);
    expect(xmasHighlight[1]).toBeGreaterThan(xmasHighlight[2]);
  });

  it('applies split-tone warmth cleanly in Lily Blush and Magical Star presets', () => {
    const blush = new Uint8ClampedArray([220, 220, 220, 255]);
    applyPhotoGradePixels(blush, 'lily-blush', 'winter-blue', 100, 10, 0);
    // Soft rose highlight should push red >= green
    expect(blush[0]).toBeGreaterThanOrEqual(blush[1]);

    const starShadow = new Uint8ClampedArray([20, 20, 20, 255]);
    applyPhotoGradePixels(starShadow, 'magical-star', 'winter-blue', 100, 0, 0);
    // Enchanted teal shadows push blue > red
    expect(starShadow[2]).toBeGreaterThan(starShadow[0]);
  });

  it('includes White Stamp among the 6 frame styles', () => {
    expect(FRAME_STYLES.length).toBe(6);
    expect(FRAME_STYLES.map((s) => s.id)).toContain('white-stamp');
  });
});

describe('stampMask geometry', () => {
  it('pads perforation holes safely away from all 4 corners for clean rounded stamp teeth', () => {
    const r = 12;
    const centers = computeScallopCenters(600, r);
    expect(centers.length).toBeGreaterThan(8);
    expect(centers[0]).toBeCloseTo(r * 2.15, 2);
    expect(centers[centers.length - 1]).toBeCloseTo(600 - r * 2.15, 2);
  });
});

describe('useTiltPolish pointer math', () => {
  const rect = { left: 100, top: 100, width: 200, height: 400 };

  it('centers neutral tilt when pointer is in the middle', () => {
    const state = computeTiltPolishTarget(200, 300, rect, 15);
    expect(state.rotateX).toBeCloseTo(0, 5);
    expect(state.rotateY).toBeCloseTo(0, 5);
  });

  it('clamps tilt angles to ±maxDeg at corners', () => {
    const topLeft = computeTiltPolishTarget(0, 0, rect, 15);
    expect(topLeft.rotateX).toBe(15);
    expect(topLeft.rotateY).toBe(-15);
    const bottomRight = computeTiltPolishTarget(999, 999, rect, 15);
    expect(bottomRight.rotateX).toBe(-15);
    expect(bottomRight.rotateY).toBe(15);
  });
});

describe('getExportDimensions', () => {
  const strip4 = FALLBACK_FRAMES[1];

  it('returns exact frame dimensions for strip export and standard square/story sizes', () => {
    expect(getExportDimensions(strip4, 'strip')).toEqual({
      width: strip4.width,
      height: strip4.height,
    });
    expect(getExportDimensions(strip4, 'square')).toEqual({ width: 1080, height: 1080 });
    expect(getExportDimensions(strip4, 'story')).toEqual({ width: 1080, height: 1920 });
  });
});

describe('Y2K pure-white sparkle stars', () => {
  it('exposes all 6 extracted Y2K star PNGs under /api/assets/stickers/', () => {
    expect(Y2K_SPARKLE_STAR_URLS.length).toBe(6);
    for (const url of Y2K_SPARKLE_STAR_URLS) {
      expect(url.startsWith('/api/assets/stickers/')).toBe(true);
      expect(url.endsWith('.png')).toBe(true);
    }
  });

  it('deterministically covers every Y2K star URL for seeds in [0, 1]', () => {
    const picked = new Set<string>();
    for (let i = 0; i < Y2K_SPARKLE_STAR_URLS.length; i++) {
      picked.add(pickY2kSparkleUrl(i / Y2K_SPARKLE_STAR_URLS.length));
    }
    expect(picked.size).toBe(Y2K_SPARKLE_STAR_URLS.length);
    expect(Y2K_SPARKLE_STAR_URLS).toContain(pickY2kSparkleUrl(1));
  });
});

describe('cameraFx optics & color science', () => {
  it('exposes all 10 camera & Instagram Story profiles with swatches and badges', () => {
    const ids = CAMERA_FX_PROFILES.map((p) => p.id);
    expect(ids).toEqual([
      'canon-slr',
      'ig-paris',
      'ig-oslo',
      'ig-rio',
      'ig-la',
      'ig-tokyo',
      'ig-vintage',
      'fujifilm',
      'digicam-ccd',
      'natural',
    ]);
    for (const p of CAMERA_FX_PROFILES) {
      expect(p.badge.length).toBeGreaterThan(0);
      expect(p.swatch.length).toBeGreaterThan(0);
    }
  });

  it('converts Tokyo Story filter pixels to crisp grayscale', () => {
    const px = new Uint8ClampedArray([210, 90, 40, 255]);
    applyCameraFxToPixels(px, 'ig-tokyo', 0);
    expect(px[0]).toBe(px[1]);
    expect(px[1]).toBe(px[2]);
  });

  it('builds live video CSS filters that respond to exposure EV', () => {
    expect(buildLiveVideoFilter('natural', 0, false)).toBe('none');
    expect(buildLiveVideoFilter('natural', 10, false)).toContain('brightness(');
    expect(buildLiveVideoFilter('canon-slr', 0, false)).toContain('brightness(');
    expect(buildLiveVideoFilter('fujifilm', 0, false)).toContain('hue-rotate(');
    expect(buildLiveVideoFilter('digicam-ccd', 0, false)).toContain('contrast(');
    expect(buildLiveVideoFilter('canon-slr', 12, false)).not.toEqual(
      buildLiveVideoFilter('canon-slr', -12, false)
    );
  });

  it('preserves exact pixels for natural at 0 EV', () => {
    const px = new Uint8ClampedArray([100, 120, 140, 255]);
    applyCameraFxToPixels(px, 'natural', 0);
    expect(Array.from(px)).toEqual([100, 120, 140, 255]);
  });

  it('warms midtones and lifts dim shadows under Canon SLR', () => {
    const mid = new Uint8ClampedArray([128, 128, 128, 255]);
    applyCameraFxToPixels(mid, 'canon-slr', 0);
    expect(mid[0]).toBeGreaterThan(mid[2]);

    const dark = new Uint8ClampedArray([30, 30, 30, 255]);
    applyCameraFxToPixels(dark, 'canon-slr', 0);
    expect(dark[0]).toBeGreaterThan(30);
  });

  it('lifts blacks and warms highlights under Fujifilm', () => {
    const dark = new Uint8ClampedArray([0, 0, 0, 255]);
    applyCameraFxToPixels(dark, 'fujifilm', 0);
    expect(dark[1]).toBeGreaterThan(0);

    const hi = new Uint8ClampedArray([220, 220, 220, 255]);
    applyCameraFxToPixels(hi, 'fujifilm', 0);
    expect(hi[0]).toBeGreaterThan(hi[2]);
  });

  it('raises brightness when exposure EV is positive', () => {
    const base = new Uint8ClampedArray([120, 120, 120, 255]);
    const brighter = new Uint8ClampedArray([120, 120, 120, 255]);
    applyCameraFxToPixels(base, 'natural', 0);
    applyCameraFxToPixels(brighter, 'natural', 10);
    expect(brighter[0]).toBeGreaterThan(base[0]);
  });
});

describe('Instagram photo filters & AR face pose', () => {
  it('preserves pixels when IG filter is none or strength is 0', () => {
    const px = new Uint8ClampedArray([180, 120, 90, 255]);
    const before = Array.from(px);
    applyIgFilterPixels(px, 'none', 100);
    expect(Array.from(px)).toEqual(before);

    applyIgFilterPixels(px, 'valencia', 0);
    expect(Array.from(px)).toEqual(before);
  });

  it('turns Moon monochrome and warms Valencia highlights', () => {
    const moonPx = new Uint8ClampedArray([220, 120, 60, 255]);
    applyIgFilterPixels(moonPx, 'moon', 100);
    expect(moonPx[0]).toBe(moonPx[1]);
    expect(moonPx[1]).toBe(moonPx[2]);

    const valPx = new Uint8ClampedArray([220, 220, 220, 255]);
    applyIgFilterPixels(valPx, 'valencia', 100);
    expect(valPx[0]).toBeGreaterThan(valPx[2]);
    expect(IG_FILTERS.length).toBe(9);
  });

  it('extracts face pose dimensions and head roll from 478 landmarks', () => {
    const lm = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
    lm[10] = { x: 0.5, y: 0.25 };
    lm[152] = { x: 0.5, y: 0.75 };
    lm[234] = { x: 0.3, y: 0.5 };
    lm[454] = { x: 0.7, y: 0.5 };
    lm[33] = { x: 0.4, y: 0.42 };
    lm[263] = { x: 0.6, y: 0.42 };
    lm[1] = { x: 0.5, y: 0.55 };

    const pose = extractFacePose(lm, 640, 480);
    expect(pose).not.toBeNull();
    expect(pose!.faceWidth).toBeCloseTo(256, 1);
    expect(pose!.faceHeight).toBeCloseTo(240, 1);
    expect(pose!.rollRad).toBeCloseTo(0, 4);
    expect(FACE_AR_FILTERS.length).toBe(5);
  });
});

describe('Live beauty & no-makeup filter', () => {
  it('exposes all 5 beauty presets including Clean Skin and Sweet Blush', () => {
    expect(BEAUTY_PRESETS.map((p) => p.id)).toEqual([
      'none',
      'clean-skin',
      'sweet-blush',
      'winter-angel',
      'peachy-glam',
    ]);
    expect(getBeautyPreset('sweet-blush').levels.blush).toBeGreaterThan(50);
    expect(getBeautyPreset('clean-skin').levels.smooth).toBeGreaterThan(60);
  });

  it('scales beauty levels cleanly by intensity percentage', () => {
    const scaled = scaleBeautyLevels({ smooth: 80, blush: 60, lip: 40, brighten: 50 }, 50);
    expect(scaled).toEqual({ smooth: 40, blush: 30, lip: 20, brighten: 25 });
  });

  it('uses only valid MediaPipe 478 landmark indices across every contour', () => {
    const groups = [
      FACE_OVAL_INDICES,
      LEFT_EYE_INDICES,
      RIGHT_EYE_INDICES,
      LEFT_BROW_INDICES,
      RIGHT_BROW_INDICES,
      OUTER_LIP_INDICES,
      INNER_LIP_INDICES,
      UPPER_LASH_LEFT,
      UPPER_LASH_RIGHT,
    ];
    for (const g of groups) {
      expect(g.length).toBeGreaterThan(0);
      for (const idx of g) {
        expect(idx).toBeGreaterThanOrEqual(0);
        expect(idx).toBeLessThan(478);
      }
    }
  });
});
