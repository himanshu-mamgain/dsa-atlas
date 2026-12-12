# DSA Atlas

Your DSA notebook: brute force → optimal, time/space complexity graphs, and side-by-side language comparisons for every problem.

**Live app: [himanshu-mamgain.github.io/dsa-atlas](https://himanshu-mamgain.github.io/dsa-atlas/)**. An installable PWA (Android, iOS, desktop) that works offline. Notes live on your device, and with a Studia account they follow you to every device.

Part of **Studia**, with [Structura](https://himanshu-mamgain.github.io/structura/) (system design) and [Schemata](https://himanshu-mamgain.github.io/schemata/) (SQL and databases). One GitHub sign-in on the [Studia site](https://himanshu-mamgain.github.io/studia/) opens all three, and the Studia daily plan mixes problems from here with topics from the other two. Problems can link to Structura topics.

## Features

- **Problems** with difficulty, platform link, topics, patterns and Structura topic links
- **Approaches**: brute force → better → optimal, each with its key idea and time/space complexity
- **Code in many languages** (C++, Java, Python, JavaScript, TypeScript, Rust, Go) in the Monaco editor (the VS Code editor), bundled locally so it works offline, with a symbol key bar on phones
- **Compare**: diff any two solutions, e.g. brute C++ vs optimal Python, with per-language notes
- **Complexity graph** of every approach, with optional reference curves
- **Spaced repetition**: problems come back after 1 → 3 → 7 → 14 → 30 → 60 days; streak and topic progress on the home screen
- **Master Checklist**: your Notion "Must Solve Problems by Pattern" list (3 tiers, 134 problems) with ticks, Notion links, practice steps and pattern signals. Snapshot in `apps/web/src/data/notion/`; regenerate with `npm run checklist -w @dsa-atlas/web`
- **Solve page** for every checklist problem (`?solve=<id>`): the statement from its Notion page, hints (core insight, dry run, edge cases…) folded away until you need them, your own editor (saved on the device), and the reference solutions from your notes, brute force → optimal. "Mark solved" ticks it off and puts it into revision.
- **Measured complexity**: runs each JavaScript solution (yours and the notes') in a Web Worker on inputs grown from the problem's example, from n = 2 up to about 250,000, on whichever variant is slowest (all equal, sorted, a palindrome, balanced brackets…), and fits O(1) … O(n!) to the work it counts: loop passes, calls, and built-ins like sort and slice. Steps instead of milliseconds, so the answer is the same every run; time is shown beside it. Code in `packages/complexity` (`inputs`, `instrument`, `fit`) and `apps/web/src/measure`.
- **Company goals**: target a company by a date (GoKwik, Ram Fincorp, ixigo, Cars24, CarDekho, or any), start from your checklist, see the pace per day and what to solve next
- **The Studia look**: five tabs along the bottom on phones and in the top bar on desktop, like Structura, with a dark theme and a light one, pattern rings and "Up next" tiles on Today
- **Backup**: JSON export/import
- **Studia account** (optional or required, your choice): sign in once with GitHub and your problems, checklist ticks, goals and solutions sync across devices (see below)
- **Public checklist**: the build publishes `/checklist.json` (ids, titles, tiers and patterns, in order, with a CORS header) for the Studia site's daily plan. No ticks or code, only what the checklist page shows.
- **Push reminders**: a daily notification at your chosen time when problems are due, sent by a Supabase Edge Function. Only titles and due dates go to the server.
- **Notion notes**: your Notion DSA notes built into the app, encrypted with a passphrase, with **Save to Notion** on each problem (see below).

## Getting started

Requires Node 20+.

```sh
npm install
npm run dev
```

Open http://localhost:5173.

## Repository

npm workspaces, TypeScript, React 19, Vite 8, Motion, Recharts, Dexie (IndexedDB), vite-plugin-pwa.

| Path | What it is |
| --- | --- |
| `apps/web` | The PWA: pages, Monaco editor, graphs, service worker |
| `packages/shared` | Data types shared by the app and the Edge Functions |
| `packages/review` | Spaced-repetition logic, shared by the app and the reminder function |
| `packages/complexity` | Big-O parsing, example parsing, input generation, step counting and curve fitting |
| `supabase/functions` | Supabase Edge Functions: `dsa-atlas-push` (subscribe, unsubscribe, test), `dsa-atlas-reminders` (hourly timer) and `dsa-atlas-notion-note`; logic in `_shared/`, deployed by `.github/workflows/supabase-functions.yml` |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the app with hot reload |
| `npm run build` | Type-checks and builds the app |
| `npm run typecheck` | Type-checks every workspace |
| `npm test` | Unit tests (Vitest) for `review` and `complexity` |
| `npm run icons -w @dsa-atlas/web` | Regenerates PWA icons from `public/favicon.svg` |

## Roadmap

1. ✅ Problems, approaches, Monaco, offline PWA, complexity graph, compare, spaced repetition
2. ✅ Push reminders (Supabase Edge Functions and Web Push)
3. ✅ Run JavaScript in the browser and measure its complexity (Python via Pyodide later)
4. Chrome extension to capture problems from LeetCode/GFG

## Studia account

DSA Atlas shares one account with Structura and Schemata: **Studia**. You sign in with GitHub on
the Studia site (`https://himanshu-mamgain.github.io/studia/`), and your data is kept in Supabase (a hosted Postgres
database with sign-in built in), one row per app in the `app_progress` table. The table, its
security rules and the setup steps live in the `studia` repo (`docs/accounts.md`).

What syncs: your problems (notes, approaches, code, revision history), Master Checklist ticks,
company goals and solve-page work (your code, saved solutions, measurements). Settings stay on
the device: theme, code language, reminder hour, the notes key.

How it syncs (`apps/web/src/account/`):

- **Read, merge, write.** After you sign in, and 4 seconds after each change, the app fetches the
  account's copy, merges it with this device's (`merge.ts`) and saves the result in both places.
  Two devices that changed different things both keep their work.
- **Merging.** A problem's note comes from the copy edited last; its revision history from both
  (the schedule from the latest review). A tick you set in the app beats Notion's tick, then the
  later tick wins. Saved solutions and measurements are combined.
- **Deleting.** A deleted problem, goal or saved solution is remembered (the `deleted` table, kept
  180 days), so another device's copy doesn't bring it back.
- **Size.** The account holds up to 500 KB per app. If your data grows past that, sync stops with
  a message, and everything stays safe on the device.

GitHub Actions variables (read at build time):

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | the Supabase Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | the publishable key: public by design (row-level security decides what each user may read or write) |
| `VITE_STUDIA_URL` | `https://himanshu-mamgain.github.io/studia`: sign in and out there |
| `VITE_REQUIRE_SIGN_IN` | `true` sends signed-out visitors to Studia's login first, then back to the page they asked for. Offline, the app still opens |

Without the first two the account button is hidden and nothing is loaded. The Supabase code is a
separate chunk, loaded only when this browser is signed in or signing in. Tests: `npm test`
(`apps/web/src/account/sync.test.ts`).

## Notion notes

Same setup as Structura. Each deploy copies your Notion DSA page and its sub-pages into the site (`apps/web/scripts/notion.ts`), encrypted with a passphrase because the site is public. The app shows them under **Notion notes**, in Ctrl+K search, and on matching problems (same title, ignoring anything in brackets, or a Notion link from the checklist). The build also refreshes the Master Checklist from Notion (`scripts/notion-checklist.ts`); ticks there apply to problems you haven't ticked or unticked in the app.

**Save to Notion** on a problem seals the note with the notes key and sends it to the `dsa-atlas-notion-note` Edge Function (`VITE_NOTE_URL`), which appends it to *<your DSA page> / Notes from DSA Atlas / <problem>*. It shows up in the app after the next deploy.

GitHub Actions settings for the build (`NOTION_TOKEN` and `NOTION_PASSPHRASE` as secrets, the rest as variables). Saving back uses the same three values as Supabase function secrets, named `DSA_ATLAS_NOTION_TOKEN`, `DSA_ATLAS_NOTION_ROOT_PAGE_ID` and `DSA_ATLAS_NOTION_PASSPHRASE`:

| Variable | Value |
| --- | --- |
| `NOTION_TOKEN` | an internal integration's secret (notion.so/profile/integrations). Share your DSA page with it (••• → Connections). Saving back needs the "Insert content" capability. Structura's integration works too. |
| `NOTION_ROOT_PAGE_ID` | your "DSA — Data Structures & Algorithms" page (its URL or id) |
| `NOTION_PASSPHRASE` | encrypts the notes; the app asks for it once per browser |
| `NOTION_EXCLUDE` | optional: comma-separated titles to leave out |
| `NOTION_MAX_DEPTH` | optional: levels of sub-pages to include (default 4) |
| `NOTION_CHECKLIST_PAGE_ID` | optional: the checklist page (defaults to the Master Checklist) |

Without a token both steps are skipped: the app hides notes and keeps the saved checklist. A Notion error never fails the build. Unchanged pages are reused from `node_modules/.cache/dsa-atlas-notion`. Test locally against a mock with `NOTION_API=<url>`. Never commit the token or generated notes.

## Deployment

**Hosting:** GitHub Pages, at https://himanshu-mamgain.github.io/dsa-atlas/, next to Structura, Schemata and Studia on the same address.

- `.github/workflows/pages.yml` builds `main` with `BASE_PATH=/dsa-atlas/` (`apps/web/src/base.ts` adds it to root paths) and publishes `apps/web/dist`.
- `.github/workflows/ci.yml` (**Check**) runs the tests, the type check, `deno check` on the functions and the build on every pull request. Every change lands through a pull request that passes it.
- Build settings are GitHub Actions variables and secrets (see the tables above).

**Server functions:** push reminders and Save to Notion run on Supabase Edge Functions (`supabase/functions/`), deployed by `.github/workflows/supabase-functions.yml` (Actions variable `SUPABASE_PROJECT_REF`, secret `SUPABASE_ACCESS_TOKEN`). Their secrets live in Supabase (Edge Functions → Secrets): `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (from `npx web-push generate-vapid-keys`; one pair for all the Studia apps) and `CRON_SECRET`. Subscriptions are stored in the `push_records` table, and an hourly `pg_cron` timer calls `dsa-atlas-reminders`; both are set up by the studia repo (`supabase/migrations/…_push.sql`, `docs/push.md`). The site finds the functions through `VITE_PUSH_URL` and `VITE_NOTE_URL`.

Netlify, the old host, went down for good in December 2026.
