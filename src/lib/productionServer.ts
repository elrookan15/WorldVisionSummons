import express, { type Express, type NextFunction, type Request, type Response } from "express";

export const CANONICAL_HOST = "worldvisionsummons.pro";
const WWW_HOST = `www.${CANONICAL_HOST}`;

/**
 * Apex is canonical. Both apex and www map to this Cloud Run service, so
 * without this both serve duplicate 200s and Google must guess. Only the
 * exact www host redirects; localhost, Cloud Run URLs, and health checks
 * pass through untouched. Path and query are preserved.
 */
export function redirectWwwToApex(req: Request, res: Response, next: NextFunction): void {
  const host = (req.headers.host ?? "").split(":")[0].toLowerCase();
  if (host !== WWW_HOST) {
    next();
    return;
  }
  res.redirect(301, `https://${CANONICAL_HOST}${req.originalUrl}`);
}
import type { Server } from "http";
import path from "path";

/**
 * Cloud Run injects PORT (default 8080). Local dev keeps 3000 when unset.
 */
export function resolveListenPort(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return 3000;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT "${raw}". Expected an integer from 1 to 65535.`);
  }
  return parsed;
}

/**
 * Serves the Vite `dist` build. Express 4.22 only matches the SPA fallback
 * with `*`. The `*all` pattern registers and then matches zero requests.
 *
 * SPA shell path is a fixed file under `distPath` — the request URL is never
 * interpolated into `sendFile`, so path traversal via the route param is not
 * possible. Absolute path is resolved and constrained to the static root.
 */
export function attachProductionFrontend(app: Express, distPath: string): void {
  const root = path.resolve(distPath);
  const indexHtml = path.resolve(root, "index.html");
  const rootPrefix = root.endsWith(path.sep) ? root : root + path.sep;
  if (!indexHtml.startsWith(rootPrefix) && indexHtml !== root) {
    throw new Error("SPA index.html resolves outside the static root");
  }

  app.use(express.static(root));
  app.get("*", (_req, res) => {
    // Fixed absolute path under `root` only; request URL is never used.
    // nosemgrep: javascript.express.security.audit.express-res-sendfile.express-res-sendfile -- SPA shell is a constant path.resolve(root, "index.html") constrained to the static root; `_req` is unused (no user-controlled path).
    res.sendFile(indexHtml);
  });
}

/** Cloud Run sends SIGTERM and allows ~10s before SIGKILL. */
export function registerGracefulShutdown(
  server: Server,
  exit: (code: number) => void = process.exit
): void {
  let closing = false;
  const shutdown = (signal: string) => {
    if (closing) return;
    closing = true;
    console.log(`Received ${signal}, draining HTTP server`);
    const timer = setTimeout(() => exit(1), 10_000);
    timer.unref();
    server.close(() => {
      clearTimeout(timer);
      exit(0);
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
