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
 * A puffy, balloon-like petal (as in the logo) pointing up (−y) in local
 * coordinates, from `inner` to `outer`, with a fully rounded tip. Rotate it
 * with `rotate(angle)` around the flower centre.
 */
export function petalPath(count: number, inner = INNER_RADIUS, outer = OUTER_RADIUS): string {
  const w = petalWidth(count, inner, outer) / 2;
  const len = outer - inner;
  const r = (n: number) => Math.round(n * 100) / 100;
  const tipY = -(outer - w); // centre of the rounded tip
  const y1 = -(inner + len * 0.1);
  const y2 = tipY + w * 0.9;
  return [
    `M 0 ${r(-inner)}`,
    `C ${r(w * 0.75)} ${r(y1)} ${r(w)} ${r(y2)} ${r(w)} ${r(tipY)}`,
    `A ${r(w)} ${r(w)} 0 0 0 ${r(-w)} ${r(tipY)}`,
    `C ${r(-w)} ${r(y2)} ${r(-w * 0.75)} ${r(y1)} 0 ${r(-inner)}`,
    'Z',
  ].join(' ');
}

/** Where the petal's specular highlight sits (near the rounded tip). */
export function petalHighlight(count: number, inner = INNER_RADIUS, outer = OUTER_RADIUS) {
  const w = petalWidth(count, inner, outer) / 2;
  return { cx: -w * 0.32, cy: -(outer - w * 0.95), rx: w * 0.3, ry: Math.min(w * 0.55, 12) };
}

/** Polar → cartesian in viewBox coordinates. */
export function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: CENTER + radius * Math.sin(rad), y: CENTER - radius * Math.cos(rad) };
}
