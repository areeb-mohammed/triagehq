# triagehq · IssueSteward

A single TypeScript application for Agent Stack 48, Specialized AI Agents.

## Local setup

Use Node 22.19+ (minimum 20.19) and npm. From this directory run `npm ci`, then `npm run dev`. Open http://127.0.0.1:3000. Development builds the dashboard once per start. Restart after edits. Run `npm test` and `npm run build` for verification, then `npm start` to serve the compiled app. SQLite uses the native better-sqlite3 package. Use a Node release with prebuilt binaries or install native build prerequisites.

No secrets are needed. To customize, copy .env.example to .env locally. Keep it private.

| Variable | Behavior |
|---|---|
| PORT | Defaults to 3000 |
| STALE_DAYS | Inactivity threshold, default 30 |
| GROQ_API_KEY | Optional. Sends issue titles and template replies to Groq when loading data. Leave blank for local-only drafting. Use only with repositories whose data you can share. |
| GROQ_MODEL | Defaults to llama-3.1-8b-instant. Use a free-tier account. Failed requests revert to templates after at most 4.5 seconds per issue. |
| GITHUB_TOKEN | Missing means fixture mode. Live mode requires repository metadata and issue read/write access. |
| REPOS | Comma-separated owner/repo list required in live mode |
| ADMIN_PASSWORD | Required for live mode. HTTP Basic username admin. Use HTTPS outside loopback. |
| BOXLITE_DISABLED | Set to 1 to disable local reproduction. Render disables it automatically. |

## Demo walkthrough

1. Start with no keys. Nine issues load automatically on first start. Load fixtures refreshes without resetting decisions. With a key configured, use Load fixtures or Sync GitHub to begin.
2. Open repo-a#284. Check the four missing fields and read the proposed reply. Expand Possible duplicates to see the overlapping words and repo-b#99.
3. Review a label and approve it. Edit the reply and save. Reject a different suggestion. Undo last restores the simulated label state.
4. Filter Audit log by #284. Check proposed, approved, executed, edited, rejected and undone entries.
5. Generate Weekly digest and Changelog. Ask Maintainer chat “What’s pending in the queue?” or “How do I run tests?”
6. Open repo-a#279. On a supported local installation, review the snippet, approve and inspect stdout, stderr and exit code. Otherwise BoxLite shows Unavailable.

## Architecture and limits

Express serves web/dist and a same-origin JSON API. The store keeps separate databases under data/ by mode and repository list. Each action state and audit snapshot share one SQLite transaction. The approval route checks the reviewed text and persists the approval before the executor reads it. Only the latest reversible execution can be undone. Undo removes a label or deletes an unchanged comment. Rejected actions do nothing. No close endpoint exists. Simulation stores receipts and decisions locally. Direct database access is trusted.

Single maintainer, one process. Use Sync GitHub to update the first page of up to 100 open issues and PRs per repo. Review changes against current GitHub state. Proposals are deduplicated per issue and label or action kind. Refresh preserves edits and terminal decisions. Failed or interrupted writes require manual reconciliation with GitHub before retrying elsewhere. GitHub and SQLite cannot commit atomically. The digest counts new items over seven days and other totals at generation time. Duplicate counts include both sides of candidate pairs. Similarity uses title word sets. Severity is advisory. History, changelog and contributor docs remain fixture-backed even in live mode. Chat recognizes limited intents and can suggest nudges. Docs matching is deliberately conservative.

The optional [BoxLite Node SDK](https://github.com/boxlite-ai/boxlite) requires local virtualization on a supported Linux or macOS host and guest images (node:22-alpine or python:3.12-alpine). Image pulls may require internet access. No cloud execution. Only the first supported fenced snippet is proposed. Guest networking is disabled and execution uses a ten-second guest timeout. Runtime discovery does not guarantee a working image or virtualization. Windows has no reproduction option in this app.

## Netlify deployment

[Open the fixture demo](https://ornate-valkyrie-cc6959.netlify.app) or see [submission materials](SUBMISSION.md). Use Node 22.19 for Netlify tooling.

- **Standalone demo** — `npm run build:demo` generates .tmp/public. The current preview runs the same queue rules in the browser, with per-browser local storage and a static /health.json. It has no external write capabilities. Browser storage can be cleared or modified, so this demo must never handle real GitHub actions.
- **Connected Netlify site** — import this repository using netlify.toml or deploy with `npx netlify deploy --prod --build` after linking. The Netlify Function serves /health and /api/* and keeps a separate fixture event history in Netlify Blobs for each visitor. Conditional writes reject concurrent updates. A seven-day session cookie identifies the visitor. Do not enter sensitive data. Leave GITHUB_TOKEN unset. To offer AI drafting, set GROQ_API_KEY privately in Netlify for the Functions runtime and redeploy. Never put a secret in a VITE_ variable, a client bundle or netlify.toml.
- **Draft with Groq** — the connected site shows this button for untouched template replies when the key is configured. Only the original fixture title and template go to Groq. The server shares successful rewrites for the same prompt across visitors for an hour. A failed or incomplete response leaves the template in place and allows another attempt after a minute. Each changed draft is logged and needs approval. No model calls happen on page load.
- **Local or private server** — use the Express app for SQLite, real GitHub access, optional Groq and approved local BoxLite runs.

## Alternative Render setup

After the repository is published with permission, connect it as a Blueprint using render.yaml. The free service is intended for the shared fixture demo only. Leave credentials unset. [Free Render filesystems are ephemeral](https://render.com/docs/free), so decisions and audit history can disappear on restart or sleep. Use persistent storage before live use. Wake the assigned service URL and request /health until it responds with ok true.

---

# IssueSteward: approval-first triage for OSS maintainers

**Submission title** — IssueSteward: approval-first GitHub triage

## Short description

IssueSteward drafts GitHub replies, spots duplicates across repositories and suggests labels. Maintainers review every change, inspect its history and undo supported actions. The demo runs offline.

## Long description

Open-source maintainers often start the week by asking for the same missing details and finding reports that describe the same bug in different repositories. IssueSteward brings that work into a single approval queue. A maintainer can see which fields a report lacks, compare matching titles, edit the proposed reply and review the exact change before it reaches GitHub.

One strict TypeScript application serves a React dashboard through Express. SQLite stores issues, decisions and an append-only audit trail. Octokit connects to GitHub. Deterministic rules work offline, while optional Groq assistance polishes drafts. BoxLite can run approved JavaScript and Python examples in a local microVM on supported machines. Contributor answers come from bundled documentation. The prototype targets small projects with up to 100 recent open items per repository. Larger deployments would benefit from webhook ingestion, indexed similarity search and durable shared storage.

## Project details

- **Track** — Specialized AI Agents
- **Categories** — Developer Tools, Productivity, Open Source
- **Technologies** — TypeScript, Node.js, React, Express, SQLite, GitHub REST API, Octokit, Groq, BoxLite, Netlify
- **Repository** — https://github.com/areeb-mohammed/triagehq
- **Demo platform** — Netlify
- **Demo URL** — https://ornate-valkyrie-cc6959.netlify.app
- **Video presentation** — [Full narrated demo](submission/IssueSteward.mp4) and [chapter guide](submission/WALKTHROUGH.md)
- **Slide presentation** — [Pitch PDF](submission/IssueSteward.pdf)
- **Cover image** — [Dashboard cover](submission/cover.png)

## Additional information

The public demo simulates GitHub changes on nine fixture issues across two repositories. Start with repo-a#284 and expand Possible duplicates to see repo-b#99. Review a label, edit a reply, reject a suggestion, then undo the label and check the audit trail. The video uses recorded React test states and synthetic narration. It also shows the GitHub, Groq and BoxLite integration tests with simulated responses. The public demo never writes to GitHub or runs snippets. A connected Netlify deployment can optionally use Groq for fixture replies. The standalone build uses templates.

## Deck outline

1. Problem — repetitive follow-ups and duplicate reports across projects.
2. Approach — explain each suggestion and let a maintainer decide.
3. Demo — review a messy export bug, edit, reject, undo and inspect the audit trail.
4. Architecture — Express, React, SQLite, Octokit, optional Groq and local BoxLite.
5. What’s next — webhooks, durable storage, team identity and indexed matching.
