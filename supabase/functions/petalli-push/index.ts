// Petalli push sender (Supabase Edge Function, Deno).
//
// Called every ~10 minutes by pg_cron. Takes due reminders from the queue and
// hands them to the browser vendors' push services. Messages are already
// encrypted on the user's device (RFC 8291), so this function only signs a
// VAPID header and forwards opaque bytes; it cannot read them.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY   base64url, from `npx web-push generate-vapid-keys`
//   VAPID_PRIVATE_KEY  base64url (the private one: never in the app or repo)
//   VAPID_SUBJECT      e.g. https://petalli-garden.netlify.app
//   CRON_SECRET        random string; the cron job sends it as x-cron-secret
// Provided automatically: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
//
// Deploy with "Verify JWT" OFF: the CRON_SECRET check below protects it.

const PUSH_HOSTS =
  /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** `Authorization` header value for one push endpoint (VAPID, RFC 8292, ES256). */
export async function vapidAuthorization(
  endpoint: string,
  keys: { publicKey: string; privateKey: string; subject: string },
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<string> {
  const pub = fromB64url(keys.publicKey); // 0x04 || x || y
  const jwk: JsonWebKey = {
    kty: 'EC',
    crv: 'P-256',
    d: keys.privateKey,
    x: b64url(pub.slice(1, 33)),
    y: b64url(pub.slice(33, 65)),
    ext: false,
  };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = new TextEncoder();
  const header = b64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64url(
    enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: nowSeconds + 12 * 3600, sub: keys.subject })),
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${header}.${claims}`)),
  );
  return `vapid t=${header}.${claims}.${b64url(signature)}, k=${keys.publicKey}`;
}

interface Due {
  endpoint: string;
  body: string;
}

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

async function handle(req: Request): Promise<Response> {
  const env = (k: string) => Deno.env.get(k) ?? '';
  if (!env('CRON_SECRET') || req.headers.get('x-cron-secret') !== env('CRON_SECRET')) {
    return new Response('unauthorized', { status: 401 });
  }
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY') || env('SUPABASE_SECRET_KEY');
  const rpc = async (fn: string, args: unknown) => {
    const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        ...(serviceKey.startsWith('eyJ') ? { Authorization: `Bearer ${serviceKey}` } : {}),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    });
    if (!res.ok) throw new Error(`${fn}: ${res.status} ${await res.text()}`);
    return res.json();
  };

  const vapid = {
    publicKey: env('VAPID_PUBLIC_KEY'),
    privateKey: env('VAPID_PRIVATE_KEY'),
    subject: env('VAPID_SUBJECT') || 'https://github.com/ivo-hr/petalli',
  };
  const due = (await rpc('push_take_due', { p_limit: 200 })) as Due[];
  let sent = 0;
  let gone = 0;
  let failed = 0;
  for (const item of due) {
    if (!PUSH_HOSTS.test(item.endpoint)) continue;
    try {
      const res = await fetch(item.endpoint, {
        method: 'POST',
        headers: {
          Authorization: await vapidAuthorization(item.endpoint, vapid),
          'Content-Encoding': 'aes128gcm',
          'Content-Type': 'application/octet-stream',
          TTL: '86400',
          Urgency: 'normal',
        },
        body: fromB64url(item.body),
      });
      if (res.status === 404 || res.status === 410) {
        gone++;
        await rpc('push_forget', { p_endpoint: item.endpoint });
      } else if (res.ok) sent++;
      else failed++;
    } catch {
      failed++;
    }
  }
  if (new Date().getUTCHours() === 3 && new Date().getUTCMinutes() < 10) await rpc('push_cleanup', {});
  return Response.json({ due: due.length, sent, gone, failed });
}

if (typeof Deno !== 'undefined') Deno.serve(handle);
