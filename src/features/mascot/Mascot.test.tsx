import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FACEWEAR, HEADWEAR, MASCOT_KINDS, NECKWEAR } from '../../domain/types';
import { vivid } from '../flower/Flower';
import { MascotAvatar } from './Mascot';

describe('mascots', () => {
  it('draws every garden friend with every head, face and neck item', () => {
    for (const kind of MASCOT_KINDS) {
      for (let i = 0; i < HEADWEAR.length; i++) {
        const look = { kind, headwear: HEADWEAR[i], face: FACEWEAR[i], neck: NECKWEAR[i] };
        const { container, unmount } = render(<MascotAvatar look={look} />);
        expect(container.querySelector('[data-face="open"]')).not.toBeNull();
        const layer = container.querySelector('[data-testid="mascot-accessories"]');
        expect(layer?.childElementCount).toBe(3);
        for (const child of layer?.children ?? []) expect(child.childElementCount).toBeGreaterThan(0);
        expect(container.querySelector('[data-testid="mascot-accessories-behind"]') !== null).toBe(look.neck === 'cape');
        unmount();
      }
    }
  });

  it('still draws looks saved with the old glasses, sunglasses and scarf flags', () => {
    const { container } = render(<MascotAvatar look={{ kind: 'frog', sunglasses: true, scarf: true }} />);
    expect(container.querySelector('#m-shades')).not.toBeNull();
    expect(container.querySelector('[data-testid="mascot-accessories"]')?.childElementCount).toBe(2);
  });

  it('blinks when idle, smiles ^‿^ when happy, closes eyes when asleep', () => {
    const { container, rerender } = render(<MascotAvatar look={{ kind: 'snail' }} />);
    expect(container.querySelector('.anim-blink')).not.toBeNull();
    rerender(<MascotAvatar look={{ kind: 'snail' }} mood="happy" />);
    expect(container.querySelector('[data-face="happy"]')).not.toBeNull();
    expect(container.querySelector('.anim-blink')).toBeNull();
    rerender(<MascotAvatar look={{ kind: 'snail' }} mood="sleeping" />);
    expect(container.querySelector('[data-face="sleeping"]')).not.toBeNull();
  });

  it('falls back to the ladybug for an unknown stored kind', () => {
    const { container } = render(<MascotAvatar look={{ kind: 'unicorn' as never }} />);
    expect(container.querySelector('[data-face]')).not.toBeNull();
  });
});

describe('vivid petal colours', () => {
  it('makes logged colours more saturated, keeps greys', () => {
    const sat = (hex: string) => {
      const n = parseInt(hex.slice(1), 16);
      const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      return Math.max(...c) - Math.min(...c);
    };
    expect(sat(vivid('#f792b8'))).toBeGreaterThan(sat('#f792b8'));
    expect(vivid('#dfe3ea')).toBe('#dfe3ea');
    expect(vivid('#9fdcae')).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('petal paint', () => {
  it('fills any logged day, keeps the dotted outline when the phase is estimated', async () => {
    const { petalPaint } = await import('../flower/Flower');
    expect(petalPaint('#f792b8', true, false)).toMatchObject({ filled: false, dotted: true, fillOpacity: 0.45 });
    expect(petalPaint('#f792b8', true, true)).toMatchObject({ filled: true, dotted: true, fillOpacity: 1 });
    expect(petalPaint('#f792b8', false, false)).toMatchObject({ filled: true, dotted: false, stroke: 'white' });
  });
});
