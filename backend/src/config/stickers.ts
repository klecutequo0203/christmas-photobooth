export type StickerCategory = 'halftone' | 'cyber' | 'comic' | 'character';

export interface StickerDef {
  id: string;
  name: string;
  category: StickerCategory;
  imageUrl: string;
  tintable: boolean;
  aspectRatio: number;
}

export const STICKERS: StickerDef[] = [
  // Uploaded Halftone Y2K Sparkles & Stars
  { id: 'y2k-halftone-star', name: 'Halftone Star', category: 'halftone', imageUrl: '/api/assets/stickers/y2k-halftone-star.png', tintable: true, aspectRatio: 0.957 },
  { id: 'y2k-halftone-sparkle', name: 'Halftone Flare', category: 'halftone', imageUrl: '/api/assets/stickers/y2k-halftone-sparkle.png', tintable: true, aspectRatio: 0.644 },
  { id: 'y2k-triple-halftone', name: 'Triple Flare', category: 'halftone', imageUrl: '/api/assets/stickers/y2k-triple-halftone.png', tintable: true, aspectRatio: 0.498 },

  // Uploaded Comic Halftone Cutouts
  { id: 'y2k-comic-bang', name: 'Comic !!', category: 'comic', imageUrl: '/api/assets/stickers/y2k-comic-bang.png', tintable: false, aspectRatio: 0.789 },
  { id: 'y2k-comic-burst', name: 'Comic Burst', category: 'comic', imageUrl: '/api/assets/stickers/y2k-comic-burst.png', tintable: false, aspectRatio: 1.631 },

  // Uploaded Snoopy & Woodstock Characters (background-removed full color)
  { id: 'y2k-snoopy-sleep', name: 'Snoopy Sleep', category: 'character', imageUrl: '/api/assets/stickers/y2k-snoopy-sleep.png', tintable: false, aspectRatio: 1.724 },
  { id: 'y2k-woodstock', name: 'Woodstock', category: 'character', imageUrl: '/api/assets/stickers/y2k-woodstock.png', tintable: false, aspectRatio: 0.793 },
  { id: 'snoopy-xmas-bow', name: 'Snoopy Red Bow', category: 'character', imageUrl: '/api/assets/stickers/snoopy-xmas-bow.png', tintable: false, aspectRatio: 0.934 },
  { id: 'snoopy-xmas-lights', name: 'Snoopy Tree Lights', category: 'character', imageUrl: '/api/assets/stickers/snoopy-xmas-lights.png', tintable: false, aspectRatio: 1.056 },
  { id: 'woodstock-xmas-santa', name: 'Woodstock Santa', category: 'character', imageUrl: '/api/assets/stickers/woodstock-xmas-santa.png', tintable: false, aspectRatio: 0.857 },
  { id: 'snoopy-xmas-tree', name: 'Snoopy Star Tree', category: 'character', imageUrl: '/api/assets/stickers/snoopy-xmas-tree.png', tintable: false, aspectRatio: 0.994 },
  { id: 'snoopy-xmas-tangled', name: 'Snoopy Lights', category: 'character', imageUrl: '/api/assets/stickers/snoopy-xmas-tangled.png', tintable: false, aspectRatio: 0.788 },
  { id: 'snoopy-xmas-costume', name: 'Snoopy Tree Suit', category: 'character', imageUrl: '/api/assets/stickers/snoopy-xmas-costume.png', tintable: false, aspectRatio: 0.729 },
  { id: 'snoopy-xmas-hug', name: 'Snoopy & Woodstock', category: 'character', imageUrl: '/api/assets/stickers/snoopy-xmas-hug.png', tintable: false, aspectRatio: 0.73 },

  // Segmented Y2K Cyber-Vector Sheet (exact masked transparent PNGs)
  { id: 'y2k-cyber-01', name: 'Orbit Slash', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-01.png', tintable: true, aspectRatio: 1.8 },
  { id: 'y2k-cyber-02', name: 'Checker Wing', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-02.png', tintable: true, aspectRatio: 1.98 },
  { id: 'y2k-cyber-03', name: 'Long Cross', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-03.png', tintable: true, aspectRatio: 0.99 },
  { id: 'y2k-cyber-04', name: 'Needle Star', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-04.png', tintable: true, aspectRatio: 0.79 },
  { id: 'y2k-cyber-05', name: 'Jet Star', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-05.png', tintable: true, aspectRatio: 1.56 },
  { id: 'y2k-cyber-06', name: 'Sharp Glint', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-06.png', tintable: true, aspectRatio: 1.05 },
  { id: 'y2k-cyber-07', name: 'Line Asterisk', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-07.png', tintable: true, aspectRatio: 1.0 },
  { id: 'y2k-cyber-08', name: 'Bold Asterisk', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-08.png', tintable: true, aspectRatio: 1.0 },
  { id: 'y2k-cyber-09', name: 'Orbit Swirl', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-09.png', tintable: true, aspectRatio: 2.2 },
  { id: 'y2k-cyber-10', name: 'Sun Dot', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-10.png', tintable: true, aspectRatio: 1.0 },
  { id: 'y2k-cyber-11', name: 'Split Star', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-11.png', tintable: true, aspectRatio: 0.88 },
  { id: 'y2k-cyber-12', name: 'Arc Slash', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-12.png', tintable: true, aspectRatio: 0.9 },
  { id: 'y2k-cyber-13', name: 'Tilted Star', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-13.png', tintable: true, aspectRatio: 0.86 },
  { id: 'y2k-cyber-14', name: 'Speed Arc', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-14.png', tintable: true, aspectRatio: 1.35 },
  { id: 'y2k-cyber-15', name: 'Thin Arc', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-15.png', tintable: true, aspectRatio: 1.32 },
  { id: 'y2k-cyber-16', name: 'Mini Jet', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-16.png', tintable: true, aspectRatio: 1.32 },
  { id: 'y2k-cyber-17', name: 'Tilt Star', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-17.png', tintable: true, aspectRatio: 1.15 },
  { id: 'y2k-cyber-18', name: 'Target Oval', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-18.png', tintable: true, aspectRatio: 1.85 },
  { id: 'y2k-cyber-19', name: 'Pill Frame', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-19.png', tintable: true, aspectRatio: 2.95 },
  { id: 'y2k-cyber-20', name: 'Burst Eight', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-20.png', tintable: true, aspectRatio: 0.88 },
  { id: 'y2k-cyber-21', name: 'Dual Dots', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-21.png', tintable: true, aspectRatio: 0.9 },
  { id: 'y2k-cyber-22', name: 'Saturn Star', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-22.png', tintable: true, aspectRatio: 1.18 },
  { id: 'y2k-cyber-23', name: 'Block Strip', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-23.png', tintable: true, aspectRatio: 2.65 },
  { id: 'y2k-cyber-24', name: 'Zigzag Beam', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-24.png', tintable: true, aspectRatio: 3.1 },
  { id: 'y2k-cyber-25', name: 'Tri Bubbles', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-25.png', tintable: true, aspectRatio: 1.12 },
  { id: 'y2k-cyber-26', name: 'Twin Stars', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-26.png', tintable: true, aspectRatio: 1.52 },
  { id: 'y2k-cyber-27', name: 'Half Check', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-27.png', tintable: true, aspectRatio: 1.4 },
  { id: 'y2k-cyber-28', name: 'Up Arrow', category: 'cyber', imageUrl: '/api/assets/stickers/y2k-cyber-28.png', tintable: true, aspectRatio: 0.78 },
];
