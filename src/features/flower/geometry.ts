/** Pure geometry for the flower. Day 1 sits at the top; days run clockwise. */

export const VIEWBOX = 400;
export const CENTER = VIEWBOX / 2;
export const INNER_RADIUS = 62;
export const OUTER_RADIUS = 178;

/** Angle in degrees (0 = up, clockwise) for petal `index` of `count`. */
export function petalAngle(index: number, count: number): number {
  return (index * 360) / count;
}

/** Petal width at its widest point; narrows as the cycle gets longer. */
export function petalWidth(count: number, inner = INNER_RADIUS, outer = OUTER_RADIUS): number {
  const midRadius = inner + (outer - inner) * 0.55;
  const arc = (2 * Math.PI * midRadius) / Math.max(count, 1);
  return Math.min(arc * 1.05, 64);
}

/**
 * A teardrop petal pointing up (−y) in local coordinates, from `inner` to
 * `outer`. Rotate it with `rotate(angle)` around the flower centre.
 */
export function petalPath(count: number, inner = INNER_RADIUS, outer = OUTER_RADIUS): string {
  const w = petalWidth(count, inner, outer) / 2;
  const len = outer - inner;
  const r = (n: number) => Math.round(n * 100) / 100;
  const y1 = -(inner + len * 0.12);
  const y2 = -(inner + len * 0.78);
  return [
    `M 0 ${r(-inner)}`,
    `C ${r(w)} ${r(y1)} ${r(w * 1.15)} ${r(y2)} 0 ${r(-outer)}`,
    `C ${r(-w * 1.15)} ${r(y2)} ${r(-w)} ${r(y1)} 0 ${r(-inner)}`,
    'Z',
  ].join(' ');
}

/** Polar → cartesian in viewBox coordinates. */
export function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: CENTER + radius * Math.sin(rad), y: CENTER - radius * Math.cos(rad) };
}
