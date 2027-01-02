import type { MuscleId } from '@/lib/muscles';

/**
 * Anatomical front and back view for the body map, in a 200 × 440 box per
 * figure. Shapes are drawn for the left half (x < 100) and mirrored, so both
 * sides match. Paths use absolute M/L/C/Q/Z commands only (see `mirror`).
 */
export const FIGURE = { width: 200, height: 440 } as const;

export type MuscleShape = { muscle: MuscleId; d: string };

/** Mirrors an absolute M/L/C/Q/Z path around the vertical centre line. */
function mirror(d: string): string {
  let isX = true;
  return d.replace(/[MLCQZ]|-?\d*\.?\d+/g, (token) => {
    if (/[MLCQZ]/.test(token)) {
      isX = true;
      return token;
    }
    const value = isX ? FIGURE.width - Number(token) : Number(token);
    isX = !isX;
    return String(Math.round(value * 100) / 100);
  });
}

const both = (d: string) => [d, mirror(d)];

function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  const k = 0.5523;
  return (
    `M${cx - rx},${cy} C${cx - rx},${cy - ry * k} ${cx - rx * k},${cy - ry} ${cx},${cy - ry} ` +
    `C${cx + rx * k},${cy - ry} ${cx + rx},${cy - ry * k} ${cx + rx},${cy} ` +
    `C${cx + rx},${cy + ry * k} ${cx + rx * k},${cy + ry} ${cx},${cy + ry} ` +
    `C${cx - rx * k},${cy + ry} ${cx - rx},${cy + ry * k} ${cx - rx},${cy} Z`
  );
}

function roundedRect(x: number, y: number, w: number, h: number, r: number): string {
  return (
    `M${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} ` +
    `L${x + w},${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} ` +
    `L${x + r},${y + h} Q${x},${y + h} ${x},${y + h - r} L${x},${y + r} Q${x},${y} ${x + r},${y} Z`
  );
}

const FOREARMS: MuscleShape[] = [
  'M54,161 C46,161 40,166 38,176 C35,190 33,206 33,218 C33,222 34,225 35,227 L41,227 ' +
    'C43,212 46,196 50,182 C52,174 54,167 54,161 Z',
  'M41,163 C37,175 35,190 34,206 L38,206 C39,191 43,177 49,165 Z',
]
  .flatMap((d) => [d, mirror(d)])
  .map((d) => ({ muscle: 'forearms', d }));

/** Body outline (head, neck, torso, arms, hands, legs, feet): not a muscle. */
export const SILHOUETTE: string[] = [
  ellipse(100, 30, 17, 22),
  roundedRect(89, 44, 22, 28, 5),
  // torso incl. shoulder caps and pelvis
  ...both(
    'M100,46 L90,48 C89,56 89,62 87,65 C80,70 70,74 61,77 C51,80 44,88 42,100 ' +
      'C41,108 43,114 46,117 L62,115 C63,128 63,142 66,160 C68,172 70,184 69,194 ' +
      'C66,204 63,214 62,228 L100,242 Z'
  ),
  // arm
  ...both(
    'M44,110 C40,124 38,140 37,158 C35,172 32,190 31,206 C30,214 30,222 31,229 ' +
      'L42,230 C43,214 46,196 50,180 C52,170 53,162 54,156 C56,140 58,126 61,112 Z'
  ),
  ...both(ellipse(36.5, 243, 7.5, 14)),
  // leg
  ...both(
    'M62,224 C59,250 59,280 62,306 C63,318 65,328 66,336 C65,346 62,358 62,372 ' +
      'C62,388 66,404 70,416 L88,417 C88,404 87,390 86,376 C86,362 87,350 88,340 ' +
      'C90,326 92,306 94,286 C96,268 98,252 100,238 Z'
  ),
  ...both('M70,413 C67,422 67,430 71,434 C77,437 87,436 90,432 C92,426 90,418 88,413 Z'),
];

export const FRONT: MuscleShape[] = [
  ...both('M88,60 C82,66 72,72 63,76 C68,79 74,80 79,79 C83,74 86,69 89,66 Z').map((d) => ({
    muscle: 'traps' as const,
    d,
  })),
  ...both(
    'M75,82 C82,80 91,81 98,83 L98,118 C92,124 82,126 73,121 C67,118 62,113 61,108 ' +
      'C62,100 65,92 70,86 C72,84 73,83 75,82 Z'
  ).map((d) => ({ muscle: 'chest' as const, d })),
  ...both(
    'M60,78 C50,80 44,88 43,100 C42,106 43,111 45,114 C47,114 49,113 50,112 ' +
      'C48,102 50,90 57,82 Z'
  ).map((d) => ({ muscle: 'side_delts' as const, d })),
  ...both(
    'M62,79 C56,84 51,93 51,104 C51,108 52,111 53,113 C57,110 60,104 63,98 ' +
      'C66,92 70,86 73,82 C70,80 66,79 62,79 Z'
  ).map((d) => ({ muscle: 'front_delts' as const, d })),
  ...both(
    'M50,116 C46,126 45,140 46,154 C49,159 55,159 57,154 C60,142 60,128 59,116 ' +
      'C56,114 52,114 50,116 Z'
  ).map((d) => ({ muscle: 'biceps' as const, d })),
  // outer (lateral) head of the triceps, visible from the front
  ...both('M46,116 C41,128 39,142 39,157 L45,157 C44,142 45,128 49,116 Z').map((d) => ({
    muscle: 'triceps' as const,
    d,
  })),
  ...FOREARMS,
  ...[
    roundedRect(87, 124, 11, 19, 4),
    roundedRect(87, 146, 11, 19, 4),
    roundedRect(87, 168, 11, 18, 4),
    'M87,189 L98,189 L98,222 C93,218 89,208 87,198 Z',
  ]
    .flatMap(both)
    .map((d) => ({ muscle: 'abs' as const, d })),
  ...both(
    'M66,117 C71,121 77,124 81,127 C83,130 84,134 84,138 L84,196 C80,202 74,206 70,208 ' +
      'C70,196 69,184 67,170 C65,154 64,134 66,117 Z'
  ).map((d) => ({ muscle: 'obliques' as const, d })),
  ...both('M65,206 C62,214 61,224 62,234 C64,240 67,240 69,236 C70,226 70,216 70,208 Z').map(
    (d) => ({ muscle: 'abductors' as const, d })
  ),
  ...[
    'M63,236 C58,260 59,290 63,316 C66,323 71,323 72,316 C72,290 72,262 71,240 Z',
    'M72,235 C69,256 69,282 72,306 C74,314 82,314 84,306 C87,282 87,258 84,237 C80,234 76,234 72,235 Z',
    'M86,286 C81,295 81,310 84,321 C88,326 94,322 94,313 C94,302 91,293 86,286 Z',
  ]
    .flatMap(both)
    .map((d) => ({ muscle: 'quads' as const, d })),
  ...both('M86,238 C85,254 86,270 87,284 C91,280 95,266 97,250 C98,244 98,240 97,238 Z').map(
    (d) => ({ muscle: 'adductors' as const, d })
  ),
  ...[
    'M83,348 C79,362 79,382 83,398 C86,401 89,397 89,390 C90,374 89,360 87,349 Z',
    'M64,350 C61,364 61,382 66,400 L71,400 C72,384 72,366 71,352 Z',
  ]
    .flatMap(both)
    .map((d) => ({ muscle: 'calves' as const, d })),
];

export const BACK: MuscleShape[] = [
  ...both(
    'M60,78 C50,80 44,88 43,100 C42,106 43,111 45,114 C47,114 49,113 50,112 ' +
      'C48,102 50,90 57,82 Z'
  ).map((d) => ({ muscle: 'side_delts' as const, d })),
  ...both(
    'M62,79 C56,84 51,93 51,104 C51,108 52,111 53,113 C58,108 63,102 67,96 ' +
      'C70,92 72,88 73,85 C70,82 66,80 62,79 Z'
  ).map((d) => ({ muscle: 'rear_delts' as const, d })),
  ...both(
    'M73,88 C68,96 65,106 66,116 C71,121 79,123 86,119 C87,110 85,100 80,93 ' +
      'C78,90 76,88 73,88 Z'
  ).map((d) => ({ muscle: 'upper_back' as const, d })),
  ...both(
    'M64,120 C62,136 64,154 69,172 C75,178 86,178 95,170 C96,160 97,150 99,144 ' +
      'C94,138 90,132 88,124 C80,127 71,126 64,120 Z'
  ).map((d) => ({ muscle: 'lats' as const, d })),
  ...both(
    'M100,50 C97,54 93,58 89,62 C81,68 71,73 63,77 C70,82 77,88 82,96 ' +
      'C88,108 95,128 100,148 Z'
  ).map((d) => ({ muscle: 'traps' as const, d })),
  ...both('M86,170 C85,186 86,200 88,212 C92,215 96,215 99,214 L99,158 C95,163 90,167 86,170 Z').map(
    (d) => ({ muscle: 'lower_back' as const, d })
  ),
  ...both(
    'M50,114 C44,122 41,138 42,154 C45,159 52,160 56,155 C59,143 59,128 58,116 ' +
      'C56,113 53,113 50,114 Z'
  ).map((d) => ({ muscle: 'triceps' as const, d })),
  ...FOREARMS,
  ...both('M66,198 C63,205 63,213 66,219 C73,213 82,210 92,209 C88,203 80,199 72,197 Z').map(
    (d) => ({ muscle: 'abductors' as const, d })
  ),
  ...both('M67,214 C63,226 64,240 70,252 C78,259 91,258 99,253 L99,216 C90,211 78,209 67,214 Z').map(
    (d) => ({ muscle: 'glutes' as const, d })
  ),
  ...[
    'M62,258 C59,280 60,302 65,322 C68,327 74,325 75,318 C76,298 76,278 75,260 Z',
    'M77,260 C77,280 78,300 80,320 C83,325 89,323 90,316 C91,296 91,276 89,262 Z',
  ]
    .flatMap(both)
    .map((d) => ({ muscle: 'hamstrings' as const, d })),
  ...both('M91,258 C90,270 91,282 93,292 C96,286 98,274 99,262 Z').map((d) => ({
    muscle: 'adductors' as const,
    d,
  })),
  ...[
    'M68,344 C63,356 63,374 68,390 C71,394 76,392 77,386 C78,370 77,354 74,344 Z',
    'M79,344 C78,358 79,376 82,392 C85,396 89,394 89,386 C90,368 89,352 86,344 Z',
    'M70,394 C71,403 73,410 76,414 L86,414 C88,408 89,401 88,394 C84,399 76,399 70,394 Z',
  ]
    .flatMap(both)
    .map((d) => ({ muscle: 'calves' as const, d })),
];
