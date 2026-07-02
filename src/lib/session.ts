// src/lib/session.ts
//
// Lightweight signed-session helper built on the Web Crypto API (available
// in both the normal Node.js runtime AND the Edge runtime that
// middleware.ts runs in). Replaces a bare "admin=1" cookie -- which anyone
// could forge by hand in devtools -- with a token that's cryptographically
// signed on the server and carries its own expiry.

function getSecret() {
  // Falls back to ADMIN_PASSWORD only if a dedicated secret isn't set, so
  // existing .env.local files keep working. For production, set a real
  // SESSION_SECRET (any long random string) in your environment.
  const secret = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!secret) {
    throw new Error("Missing SESSION_SECRET (or ADMIN_PASSWORD) in environment");
  }
  return secret;
}

async function getKey() {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toHex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sign(value: string) {
  const key = await getKey();
  const enc = new TextEncoder();
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(value));
  return toHex(sig);
}

/** Creates a signed token: `${role}.${expiryTimestamp}.${signature}` */
export async function createSessionToken(role: string, ttlSeconds = 60 * 60 * 24 * 7) {
  const expires = Date.now() + ttlSeconds * 1000;
  const payload = `${role}.${expires}`;
  const signature = await sign(payload);
  return `${payload}.${signature}`;
}

function timingSafeEqualHex(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Verifies a token and returns the role if valid + unexpired, otherwise null. */
export async function verifySessionToken(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [role, expiresStr, signature] = parts;
  const payload = `${role}.${expiresStr}`;
  const expected = await sign(payload);

  if (!timingSafeEqualHex(signature, expected)) return null;

  const expires = Number(expiresStr);
  if (!Number.isFinite(expires) || Date.now() > expires) return null;

  return role;
}
