/**
 * Client-side encryption for cloud records (Web Crypto only).
 *
 * One random 256-bit data key per account. Two non-extractable sub-keys are
 * derived from it with HKDF: AES-256-GCM for record contents, and HMAC-SHA-256
 * for opaque record ids (so dates never appear in clear text on the server).
 * See docs/SECURITY.md for what this does and does not protect against.
 */

export interface SyncKeys {
  enc: CryptoKey;
  mac: CryptoKey;
  version: number;
}

const utf8 = new TextEncoder();
const fromUtf8 = new TextDecoder();

export function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

export function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** A fresh random data key, base64 (44 chars). */
export function generateDataKey(): string {
  return toBase64(crypto.getRandomValues(new Uint8Array(32)));
}

export async function deriveKeys(dataKeyB64: string, version: number): Promise<SyncKeys> {
  const raw = fromBase64(dataKeyB64);
  if (raw.length !== 32) throw new Error('Invalid data key');
  const base = await crypto.subtle.importKey('raw', raw, 'HKDF', false, ['deriveKey']);
  // HKDF labels use the app's former name (Floue). Never change them: existing
  // cloud data was encrypted with keys derived from these exact strings.
  const params = (info: string): HkdfParams => ({
    name: 'HKDF',
    hash: 'SHA-256',
    salt: utf8.encode('floue-sync'),
    info: utf8.encode(info),
  });
  const enc = await crypto.subtle.deriveKey(
    params('floue-enc-v1'),
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  const mac = await crypto.subtle.deriveKey(
    params('floue-id-v1'),
    base,
    { name: 'HMAC', hash: 'SHA-256', length: 256 },
    false,
    ['sign'],
  );
  return { enc, mac, version };
}

/** Opaque, stable cloud id for a local key such as `daily_log:2026-11-27`. */
export async function recordIdFor(keys: SyncKeys, localKey: string): Promise<string> {
  const sig = await crypto.subtle.sign('HMAC', keys.mac, utf8.encode(localKey));
  return toBase64Url(new Uint8Array(sig));
}

/** Binds a ciphertext to its owner, row and kind, so rows can't be swapped. */
export function aadFor(userId: string, recordId: string, kind: string, keyVersion: number): string {
  return `${userId}|${recordId}|${kind}|${keyVersion}`;
}

export async function encryptJson(
  keys: SyncKeys,
  aad: string,
  value: unknown,
): Promise<{ ciphertext: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: utf8.encode(aad) },
    keys.enc,
    utf8.encode(JSON.stringify(value)),
  );
  return { ciphertext: toBase64(new Uint8Array(data)), iv: toBase64(iv) };
}

/** Throws if the data was tampered with, moved to another row, or the key is wrong. */
export async function decryptJson<T>(keys: SyncKeys, aad: string, ciphertext: string, iv: string): Promise<T> {
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(iv), additionalData: utf8.encode(aad) },
    keys.enc,
    fromBase64(ciphertext),
  );
  return JSON.parse(fromUtf8.decode(data)) as T;
}
