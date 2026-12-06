/**
 * Where the app is served from. On GitHub Pages that is a sub-folder (/dsa-atlas/), so every
 * root path the app builds ("/?page=checklist", "/sw.js", "/notion/index.json") needs it
 * in front. BASE is "" when the app is served from the root. Build scripts in Node read
 * the same setting from BASE_PATH.
 */
// In the browser Vite sets BASE_URL; build scripts run in Node and read BASE_PATH.
const node = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
const raw: string = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? node?.env?.BASE_PATH ?? "/"
export const BASE = raw === "/" || raw === "./" ? "" : raw.replace(/\/$/, "")

/** Puts the base in front of a root path ("/x" → "/dsa-atlas/x"); anything else is left alone. */
export function withBase<T extends string | undefined>(path: T): T {
  if (!BASE || !path || !path.startsWith("/") || path.startsWith("//")) return path
  if (path === BASE || path.startsWith(BASE + "/") || path.startsWith(BASE + "?")) return path
  return (BASE + path) as T
}

/** The app's own path without the base: "/dsa-atlas/?page=notes" keeps only "/?page=notes". */
export function stripBase(pathname: string): string {
  if (!BASE || !pathname.startsWith(BASE)) return pathname
  return pathname.slice(BASE.length) || "/"
}
