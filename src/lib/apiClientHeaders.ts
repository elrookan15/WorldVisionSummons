/**
 * Client headers for the WVS API. No secret ships in the browser bundle:
 * the server issues an HttpOnly session cookie (see src/lib/apiAuth.ts)
 * which same-origin fetch sends automatically.
 */
export function withWvsApiHeaders(
  headers: Record<string, string> = {}
): Record<string, string> {
  return { ...headers };
}
