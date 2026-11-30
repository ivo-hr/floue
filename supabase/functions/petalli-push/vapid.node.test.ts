import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { vapidAuthorization } from './index';

const b64url = (b: Buffer | Uint8Array) => Buffer.from(b).toString('base64url');

describe('VAPID authorization (sender)', () => {
  it('signs an ES256 JWT for the push service origin that verifies with the public key', async () => {
    const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const jwk = privateKey.export({ format: 'jwk' }) as { d: string; x: string; y: string };
    const raw = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]);
    const keys = { publicKey: b64url(raw), privateKey: jwk.d, subject: 'https://petalli-garden.netlify.app' };

    const header = await vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc', keys, 1_000_000);
    const [, token, k] = header.match(/^vapid t=([^,]+), k=(.+)$/)!;
    expect(k).toBe(keys.publicKey);
    const [h, c, s] = token!.split('.');
    expect(JSON.parse(Buffer.from(c!, 'base64url').toString())).toEqual({
      aud: 'https://fcm.googleapis.com',
      exp: 1_000_000 + 12 * 3600,
      sub: keys.subject,
    });

    const verifyKey = await crypto.subtle.importKey(
      'jwk',
      publicKey.export({ format: 'jwk' }) as JsonWebKey,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    );
    const ok = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      verifyKey,
      Buffer.from(s!, 'base64url'),
      new TextEncoder().encode(`${h}.${c}`),
    );
    expect(ok).toBe(true);
  });
});
