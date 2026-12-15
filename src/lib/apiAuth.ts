/**
 * Shared-secret gate for Gemini proxy routes.
 *
 * - WVS_API_SECRET unset: allow when NODE_ENV !== "production"; fail-closed (403) in production.
 * - WVS_API_SECRET set: require a server-issued HttpOnly session cookie
 *   (HMAC-signed with the runtime secret, which never reaches the browser),
 *   or matching X-WVS-API-Key / Authorization: Bearer for non-browser callers.
 *
 * This is a deploy gate against casual abuse, not end-user OAuth. The secret
 * lives only in Secret Manager / runtime env (Cloud Run --set-secrets).
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

// Browser-safe constant lives in ./wvsApiKey.ts so the Vite client bundle
// never pulls node:crypto in via apiClientHeaders.ts. Re-exported here to
// keep the existing import surface for server code and tests.
import { WVS_API_KEY_HEADER } from "./wvsApiKey";
export { WVS_API_KEY_HEADER };

export type ApiAuthEnv = {
  secret: string | undefined;
  nodeEnv: string | undefined;
};

export type ApiAuthOk = { ok: true };
export type ApiAuthDenied = {
  ok: false;
  status: 401 | 403;
  code: string;
  message: string;
};
export type ApiAuthResult = ApiAuthOk | ApiAuthDenied;

type HeaderReader = {
  get(name: string): string | null | undefined;
};

/** Constant-time compare. Length mismatch still returns false without throwing. */
export function sharedSecretMatches(provided: string, secret: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(secret, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export const WVS_SESSION_COOKIE = "wvs_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function signSession(expiresAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`wvs-session:${expiresAt}`).digest("base64url");
}

/** Cookie value only (no secret material): "<expiresAtMs>.<hmac>". */
export function issueWvsSessionCookie(secret: string, now = Date.now()): string {
  const expiresAt = now + SESSION_TTL_MS;
  return `${expiresAt}.${signSession(expiresAt, secret)}`;
}

export function wvsSessionCookieHeader(secret: string, secure: boolean): string {
  const attrs = [
    `${WVS_SESSION_COOKIE}=${issueWvsSessionCookie(secret)}`,
    "Path=/", "HttpOnly", "SameSite=Strict",
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) attrs.push("Secure");
  return attrs.join("; ");
}

function sessionCookieValid(headers: HeaderReader, secret: string, now = Date.now()): boolean {
  const raw = headers.get("cookie") || headers.get("Cookie");
  if (!raw) return false;
  const pair = raw.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${WVS_SESSION_COOKIE}=`));
  if (!pair) return false;
  const value = pair.slice(WVS_SESSION_COOKIE.length + 1);
  const dot = value.indexOf(".");
  if (dot <= 0) return false;
  const expiresAt = Number(value.slice(0, dot));
  if (!Number.isFinite(expiresAt) || expiresAt <= now) return false;
  return sharedSecretMatches(value.slice(dot + 1), signSession(expiresAt, secret));
}

function readProvidedSecret(headers: HeaderReader): string | undefined {
  // Node joins duplicate request headers with ", " (e.g. when a client sends
  // both "x-wvs-api-key" and "X-WVS-API-Key"). Accept the first value so a
  // duplicated header can't fail the exact secret comparison.
  const firstHeaderValue = (value: string | null | undefined): string | undefined => {
    const first = value?.split(",")[0]?.trim();
    return first ? first : undefined;
  };
  const headerKey = firstHeaderValue(headers.get(WVS_API_KEY_HEADER))
    || firstHeaderValue(headers.get("X-WVS-API-Key"));
  if (headerKey) return headerKey;

  const auth = headers.get("authorization")?.trim() || headers.get("Authorization")?.trim();
  if (auth && /^bearer\s+/i.test(auth)) {
    return auth.replace(/^bearer\s+/i, "").trim();
  }
  return undefined;
}

export function evaluateApiAuth(
  headers: HeaderReader,
  env: ApiAuthEnv = {
    secret: process.env.WVS_API_SECRET,
    nodeEnv: process.env.NODE_ENV,
  }
): ApiAuthResult {
  const secret = env.secret?.trim();
  const isProd = env.nodeEnv === "production";

  if (!secret) {
    if (isProd) {
      return {
        ok: false,
        status: 403,
        code: "API_SECRET_REQUIRED",
        message:
          "WVS_API_SECRET must be set in production. Gemini proxy routes reject unauthenticated requests fail-closed.",
      };
    }
    return { ok: true };
  }

  if (sessionCookieValid(headers, secret)) return { ok: true };
  const provided = readProvidedSecret(headers);
  if (!provided || !sharedSecretMatches(provided, secret)) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      message:
        "Missing or invalid API credentials. Load the app first for a session cookie, or send X-WVS-API-Key matching WVS_API_SECRET.",
    };
  }
  return { ok: true };
}

/**
 * Issue/refresh the session cookie on page loads so the browser can call the
 * gated API without ever seeing WVS_API_SECRET. No-op when secret unset.
 */
export function issueWvsSession(req: Request, res: Response, next: NextFunction): void {
  const secret = process.env.WVS_API_SECRET?.trim();
  if (secret && !sessionCookieValid({ get: (n) => req.header(n) }, secret)) {
    const secure = req.secure || req.header("x-forwarded-proto") === "https";
    res.setHeader("Set-Cookie", wvsSessionCookieHeader(secret, secure));
  }
  next();
}

/** Express middleware — apply to /api/generate-*, /api/chat, /api/summons/* AI routes. */
export function requireWvsApiAuth(req: Request, res: Response, next: NextFunction): void {
  // Cookie auth is ambient: reject cross-origin browser calls (CSRF/abuse).
  // Header-secret callers are non-browser and exempt.
  const origin = req.header("origin");
  const hasHeaderSecret = Boolean(req.header(WVS_API_KEY_HEADER) || req.header("authorization"));
  if (origin && !hasHeaderSecret) {
    let originHost = "";
    try { originHost = new URL(origin).host; } catch { originHost = ""; }
    if (!originHost || originHost !== req.header("host")) {
      res.status(403).json({ error: "CROSS_ORIGIN", message: "Cross-origin API calls are not allowed." });
      return;
    }
  }
  const result = evaluateApiAuth({
    get: (name) => req.header(name),
  });
  if (result.ok === false) {
    const denied: ApiAuthDenied = result;
    res.status(denied.status).json({
      error: denied.code,
      message: denied.message,
    });
    return;
  }
  next();
}
