import type { MascotKind } from '../../domain/types';

/** How each friend arrives and leaves: bugs with wings fly, hoppers jump, the rest crawl. */
export type Travel = 'fly' | 'jump' | 'crawl';

export function travelOf(kind: MascotKind): Travel {
  if (kind === 'bee' || kind === 'butterfly' || kind === 'dragonfly') return 'fly';
  if (kind === 'frog' || kind === 'hedgehog' || kind === 'shellduck') return 'jump';
  return 'crawl';
}

/** Milliseconds; keep in sync with the keyframes in index.css. */
export const ENTER_MS: Record<Travel, number> = { fly: 1300, jump: 1400, crawl: 1700 };
export const LEAVE_MS: Record<Travel, number> = { fly: 750, jump: 900, crawl: 900 };

const listeners = new Set<() => void>();

/** Ask the garden friend on the flower to pop out and come back. */
export function hopMascot(): void {
  for (const l of listeners) l();
}

export function onMascotHop(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
