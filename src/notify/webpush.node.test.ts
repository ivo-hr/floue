import { createECDH, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: no types; the reference implementation used by the web-push library.
import ece from 'http_ece';
import { b64url, encryptPushPayload, fromB64url } from './webpush';

describe('web push encryption (RFC 8291)', () => {
  it('produces a body that an independent implementation can decrypt', async () => {
    // A browser's push subscription keys.
    const receiver = createECDH('prime256v1');
    receiver.generateKeys();
    const auth = randomBytes(16);
    const keys = { p256dh: b64url(receiver.getPublicKey()), auth: b64url(auth) };

    const message = JSON.stringify({ title: 'Pip 🐞', body: 'Your period might start in 3 days 🌸' });
    const body = await encryptPushPayload(keys, new TextEncoder().encode(message));

    const plain = ece.decrypt(Buffer.from(body), {
      version: 'aes128gcm',
      privateKey: receiver,
      authSecret: auth,
    }) as Buffer;
    expect(plain.toString('utf8')).toBe(message);
  });

  it('never repeats ciphertext for the same message', async () => {
    const receiver = createECDH('prime256v1');
    receiver.generateKeys();
    const keys = { p256dh: b64url(receiver.getPublicKey()), auth: b64url(randomBytes(16)) };
    const msg = new TextEncoder().encode('same');
    const a = await encryptPushPayload(keys, msg);
    const b = await encryptPushPayload(keys, msg);
    expect(b64url(a)).not.toBe(b64url(b));
  });

  it('round-trips base64url', () => {
    const bytes = new Uint8Array([0, 255, 62, 63, 1, 2, 3]);
    expect(Array.from(fromB64url(b64url(bytes)))).toEqual(Array.from(bytes));
  });
});
