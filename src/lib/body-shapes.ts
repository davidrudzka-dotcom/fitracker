import type { MuscleId } from '@/lib/muscles';

/**
 * Stylised front and back view of the body. Each muscle region is filled with
 * its traffic-light colour for the selected week and can be tapped.
 * Coordinates are in a 160 × 340 box per figure, mirrored around x = 80.
 */
export type Shape =
  | { kind: 'path'; d: string }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; r: number };

const p = (d: string): Shape => ({ kind: 'path', d });
const e = (cx: number, cy: number, rx: number, ry: number): Shape => ({ kind: 'ellipse', cx, cy, rx, ry });
const r = (x: number, y: number, w: number, h: number, rr: number): Shape => ({ kind: 'rect', x, y, w, h, r: rr });

/** Head, neck, hips, hands, knees and feet: not muscles, drawn neutral. */
export const NEUTRAL: Shape[] = [
  e(80, 24, 15, 18),
  r(73, 38, 14, 14, 4),
  p('M60 150 L100 150 L104 170 L56 170 Z'),
  e(38, 168, 6, 8),
  e(122, 168, 6, 8),
  e(67, 248, 8, 7),
  e(93, 248, 8, 7),
  e(67, 326, 9, 5),
  e(93, 326, 9, 5),
];

const ARMS_FOREARMS: Shape[] = [
  p('M36 116 Q30 136 34 160 L42 160 Q48 136 46 116 Z'),
  p('M124 116 Q130 136 126 160 L118 160 Q112 136 114 116 Z'),
];

const SHOULDERS: Shape[] = [e(48, 68, 12, 13), e(112, 68, 12, 13)];

export const FRONT: [MuscleId, Shape[]][] = [
  ['traps', [p('M73 46 L56 58 L73 56 Z'), p('M87 46 L104 58 L87 56 Z')]],
  ['shoulders', SHOULDERS],
  [
    'chest',
    [
      p('M79 58 L60 60 Q54 74 60 88 Q70 94 79 90 Z'),
      p('M81 58 L100 60 Q106 74 100 88 Q90 94 81 90 Z'),
    ],
  ],
  [
    'abs',
    [
      r(67, 94, 26, 54, 8),
      p('M64 96 L58 94 Q54 120 60 146 L64 148 Z'),
      p('M96 96 L102 94 Q106 120 100 146 L96 148 Z'),
    ],
  ],
  ['biceps', [e(42, 96, 8, 17), e(118, 96, 8, 17)]],
  ['forearms', ARMS_FOREARMS],
  [
    'quads',
    [
      p('M57 172 Q52 206 58 240 L76 240 Q80 206 78 172 Z'),
      p('M103 172 Q108 206 102 240 L84 240 Q80 206 82 172 Z'),
    ],
  ],
  [
    'calves',
    [
      p('M60 258 Q56 286 62 318 L72 318 Q76 286 74 258 Z'),
      p('M100 258 Q104 286 98 318 L88 318 Q84 286 86 258 Z'),
    ],
  ],
];

export const BACK: [MuscleId, Shape[]][] = [
  [
    'lats',
    [
      p('M79 70 L62 70 Q54 96 64 124 L79 126 Z'),
      p('M81 70 L98 70 Q106 96 96 124 L81 126 Z'),
    ],
  ],
  ['traps', [p('M80 42 L56 58 L70 66 L80 102 L90 66 L104 58 Z')]],
  ['shoulders', SHOULDERS],
  ['lower_back', [r(68, 128, 24, 20, 6)]],
  ['triceps', [e(42, 96, 8, 17), e(118, 96, 8, 17)]],
  ['forearms', ARMS_FOREARMS],
  ['glutes', [e(70, 162, 12, 13), e(90, 162, 12, 13)]],
  [
    'hamstrings',
    [
      p('M57 178 Q53 210 59 240 L76 240 Q79 210 78 178 Z'),
      p('M103 178 Q107 210 101 240 L84 240 Q81 210 82 178 Z'),
    ],
  ],
  [
    'calves',
    [
      p('M59 256 Q53 280 61 306 Q67 314 73 306 Q77 280 74 256 Z'),
      p('M101 256 Q107 280 99 306 Q93 314 87 306 Q83 280 86 256 Z'),
    ],
  ],
];

