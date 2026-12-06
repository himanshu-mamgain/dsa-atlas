import { handleNote } from "../_shared/notion-note.ts";
import { json, preflight } from "../_shared/http.ts";

// DSA Atlas's "Save to Notion", called at VITE_NOTE_URL. What it does: _shared/notion-note.ts.

Deno.serve((req) => preflight(req) ?? handleNote(req, (name) => Deno.env.get(name), (body, status) => json(req, body, status)));
