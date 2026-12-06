import { useSyncExternalStore } from "react";
import { withBase } from "./base";

/**
 * Tiny query-string router, like Structura's:
 *   ?problem=<id>           read view
 *   ?problem=<id>&edit=1    editor
 *   ?goal=<id>              one company goal
 *   ?note=<id>              one of your Notion notes
 *   ?solve=<item id>        solve a Master Checklist problem
 *   ?page=checklist&pattern=<pattern>   the checklist, opened at one pattern
 *   ?page=problems|settings|revise|checklist|goals
 *   ?page=problems&structura=<topic id>   problems linked to a Structura topic
 */
export type Route =
  | { name: "home" }
  | { name: "problems"; structura?: string }
  | { name: "settings" }
  | { name: "revise" }
  | { name: "checklist"; pattern?: string }
  | { name: "solve"; id: string }
  | { name: "goals" }
  | { name: "goal"; id: string }
  | { name: "notes" }
  | { name: "note"; id: string }
  | { name: "problem"; id: string; edit?: boolean };

const PAGES = ["settings", "revise", "checklist", "goals", "notes"] as const;

function parse(): Route {
  const q = new URLSearchParams(location.search);
  const id = q.get("problem");
  if (id) return { name: "problem", id, edit: q.get("edit") === "1" };
  const solve = q.get("solve");
  if (solve) return { name: "solve", id: solve };
  const goal = q.get("goal");
  if (goal) return { name: "goal", id: goal };
  const note = q.get("note");
  if (note) return { name: "note", id: note };
  const page = q.get("page");
  if (page === "problems") return { name: "problems", structura: q.get("structura") ?? undefined };
  if (page === "checklist") return { name: "checklist", pattern: q.get("pattern") ?? undefined };
  if (PAGES.includes(page as (typeof PAGES)[number])) return { name: page as (typeof PAGES)[number] };
  return { name: "home" };
}

let current = parse();
const listeners = new Set<() => void>();

window.addEventListener("popstate", () => {
  current = parse();
  listeners.forEach((l) => l());
});

export function navigate(href: string, { replace = false } = {}) {
  href = withBase(href);
  if (replace) history.replaceState(null, "", href);
  else history.pushState(null, "", href);
  current = parse();
  listeners.forEach((l) => l());
  if (!replace) window.scrollTo({ top: 0 });
}

export const hrefFor = (r: Route) => withBase(pathFor(r));

const pathFor = (r: Route) => {
  if (r.name === "home") return "/";
  if (r.name === "problems" && r.structura) return `/?page=problems&structura=${encodeURIComponent(r.structura)}`;
  if (r.name === "problem") return `/?problem=${encodeURIComponent(r.id)}${r.edit ? "&edit=1" : ""}`;
  if (r.name === "goal") return `/?goal=${encodeURIComponent(r.id)}`;
  if (r.name === "solve") return `/?solve=${encodeURIComponent(r.id)}`;
  if (r.name === "checklist" && r.pattern) return `/?page=checklist&pattern=${encodeURIComponent(r.pattern)}`;
  if (r.name === "note") return `/?note=${encodeURIComponent(r.id)}`;
  return `/?page=${r.name}`;
};

/** Which nav item a route belongs to. */
/** Which tab a route belongs to. */
export type Section = "home" | "checklist" | "revise" | "goals" | "library" | "settings";
export const section = (r: Route): Section =>
  r.name === "solve" || r.name === "checklist"
    ? "checklist"
    : r.name === "goal" || r.name === "goals"
      ? "goals"
      : r.name === "problem" || r.name === "problems" || r.name === "note" || r.name === "notes"
        ? "library"
        : r.name;

export function useRoute(): Route {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}
