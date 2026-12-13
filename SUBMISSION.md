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