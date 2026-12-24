export interface FrameSlot {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FrameTemplate {
  id: string;
  name: string;
  subtitle: string;
  photoCount: number;
  width: number;
  height: number;
  footerY: number;
  footerHeight: number;
  slots: FrameSlot[];
}

export const FRAMES: FrameTemplate[] = [
  {
    id: 'strip-3',
    name: '3-Strip',
    subtitle: 'Classic trio strip',
    photoCount: 3,
    width: 600,
    height: 1680,
    footerY: 1500,
    footerHeight: 150,
    slots: [
      { x: 44, y: 44, width: 512, height: 460 },
      { x: 44, y: 528, width: 512, height: 460 },
      { x: 44, y: 1012, width: 512, height: 460 },
    ],
  },
  {
    id: 'strip-4',
    name: '4-Strip',
    subtitle: 'Signature booth strip',
    photoCount: 4,
    width: 600,
    height: 1860,
    footerY: 1676,
    footerHeight: 156,
    slots: [
      { x: 44, y: 44, width: 512, height: 388 },
      { x: 44, y: 454, width: 512, height: 388 },
      { x: 44, y: 864, width: 512, height: 388 },
      { x: 44, y: 1274, width: 512, height: 388 },
    ],
  },
  {
    id: 'grid-2x2',
    name: '2 × 2',
    subtitle: 'Winter postcard grid',
    photoCount: 4,
    width: 1000,
    height: 1260,
    footerY: 1094,
    footerHeight: 136,
    slots: [
      { x: 46, y: 46, width: 442, height: 500 },
      { x: 512, y: 46, width: 442, height: 500 },
      { x: 46, y: 570, width: 442, height: 500 },
      { x: 512, y: 570, width: 442, height: 500 },
    ],
  },
  {
    // Editorial two-page Dreamy Booth spread — ZERO overlap over portraits
    id: 'dreamy-5',
    name: '5-Dreamy',
    subtitle: 'Editorial book spread',
    photoCount: 5,
    width: 1440,
    height: 1040,
    footerY: 726,
    footerHeight: 82,
    slots: [
      { x: 184, y: 214, width: 332, height: 472 },
      { x: 708, y: 14, width: 356, height: 444 },
      { x: 1072, y: 14, width: 356, height: 444 },
      { x: 708, y: 582, width: 356, height: 444 },
      { x: 1072, y: 582, width: 356, height: 444 },
    ],
  },
  {
    id: 'grid-2x3',
    name: '2 × 3',
    subtitle: 'Six-cut archival sheet',
    photoCount: 6,
    width: 1000,
    height: 1680,
    footerY: 1516,
    footerHeight: 136,
    slots: [
      { x: 46, y: 46, width: 442, height: 468 },
      { x: 512, y: 46, width: 442, height: 468 },
      { x: 46, y: 538, width: 442, height: 468 },
      { x: 512, y: 538, width: 442, height: 468 },
      { x: 46, y: 1030, width: 442, height: 468 },
      { x: 512, y: 1030, width: 442, height: 468 },
    ],
  },
];

export function isValidFrameId(frameId: string): boolean {
  return FRAMES.some((frame) => frame.id === frameId);
}
