import crypto from "crypto";

const rawQrSecret = process.env.QR_HMAC_SECRET;
if (!rawQrSecret && process.env.NODE_ENV === "production") {
  throw new Error("CRITICAL: QR_HMAC_SECRET environment variable must be set in .env");
}
const QR_HMAC_SECRET = rawQrSecret || "dev_only_fallback_qr_secret";

export type QRTokenType =
  | "LOBBY"
  | "TASK"
  | "DUEL"
  | "FINAL"
  | "CYPHER"
  | "TREASURE_STEP"
  | "EASTER_EGG";

export interface QRTokenPayload {
  v: 1;
  t: QRTokenType;
  id: string; // userId for LOBBY/TASK, teamId for DUEL/FINAL, questId for CYPHER
  ts: number; // Unix seconds
}

/**
 * Generates an HMAC-SHA256 signed QR code string:
 * Format: EMSI1.<base64url(payload)>.<hmac_hex>
 */
export function signQRToken(
  type: QRTokenType,
  entityId: string,
  entitySecret: string
): string {
  const payload: QRTokenPayload = {
    v: 1,
    t: type,
    id: entityId,
    ts: Math.floor(Date.now() / 1000),
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const hmac = crypto
    .createHmac("sha256", `${QR_HMAC_SECRET}:${entitySecret}`)
    .update(payloadB64)
    .digest("hex")
    .slice(0, 32);

  return `EMSI1.${payloadB64}.${hmac}`;
}

/**
 * Decodes the unverified payload from a scanned QR code so the server can look up
 * the User or Team and verify its entitySecret.
 */
export function extractQRToken(raw: string): string {
  const trimmed = raw.trim();
  const idx = trimmed.indexOf("EMSI1.");
  if (idx !== -1) {
    return trimmed.slice(idx).split(/[?#&\s]/)[0];
  }
  return trimmed;
}

export function decodeQRToken(token: string): {
  payload: QRTokenPayload;
  payloadB64: string;
  signature: string;
} | null {
  try {
    const clean = extractQRToken(token);
    const parts = clean.split(".");
    if (parts.length !== 3 || parts[0] !== "EMSI1") return null;
    const [, payloadB64, signature] = parts;
    const raw = Buffer.from(payloadB64, "base64url").toString("utf8");
    const payload = JSON.parse(raw) as QRTokenPayload;
    if (payload.v !== 1 || !payload.t || !payload.id || !payload.ts) {
      return null;
    }
    return { payload, payloadB64, signature };
  } catch {
    return null;
  }
}

/**
 * Cryptographically verifies a scanned QR token signature and checks expiration window.
 * Default maxAgeSeconds = 3600 (1 hour) or rotating 5-minute window.
 */
export function verifyQRTokenSignature(
  payloadB64: string,
  signature: string,
  entitySecret: string,
  timestamp: number,
  maxAgeSeconds = 7200
): boolean {
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > maxAgeSeconds) {
    return false;
  }

  const expectedHmac = crypto
    .createHmac("sha256", `${QR_HMAC_SECRET}:${entitySecret}`)
    .update(payloadB64)
    .digest("hex")
    .slice(0, 32);

  try {
    return crypto.timingSafeEqual(
      Buffer.from(signature, "utf8"),
      Buffer.from(expectedHmac, "utf8")
    );
  } catch {
    return false;
  }
}
