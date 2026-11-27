import { describe, expect, it } from 'vitest';
import { CENTER, petalAngle, petalPath, petalWidth, polar } from './geometry';

describe('flower geometry', () => {
  it('spreads petals evenly clockwise from the top', () => {
    expect(petalAngle(0, 28)).toBe(0);
    expect(petalAngle(7, 28)).toBe(90);
    expect(petalAngle(14, 28)).toBe(180);
  });

  it('narrows petals for longer cycles but caps very short ones', () => {
    expect(petalWidth(40)).toBeLessThan(petalWidth(25));
    expect(petalWidth(3)).toBe(64);
  });

  it('builds a closed path', () => {
    const d = petalPath(28);
    expect(d.startsWith('M 0 -62')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
  });

  it('converts polar coordinates (0° = up)', () => {
    const top = polar(0, 100);
    expect(top.x).toBeCloseTo(CENTER);
    expect(top.y).toBeCloseTo(CENTER - 100);
    const right = polar(90, 100);
    expect(right.x).toBeCloseTo(CENTER + 100);
  });
});
