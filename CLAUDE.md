# Project rules

Work only in this folder. Maintain a single strict TypeScript app named triagehq. No workspaces. Never commit or push unless asked. Never print, log or commit keys, or ask for secrets in chat. Keep .env private.

Use the approval queue for all effects including local reproduction. Persist approval before execution, log every proposal and transition exactly once and never modify audit history. Never close an issue. Stale handling proposes comments only. Severity stays advisory. Preserve undo and reject semantics. Chat can read and propose only.

Use SQLite, Octokit with GITHUB_TOKEN, offline fixtures without it, optional free-tier Groq with template fallback and local BoxLite only. Keep docs answers grounded. Follow web/DESIGN.md and avoid unnecessary animation dependencies. Preserve all sixteen features documented in README and the source modules. Run npm test, npm run build, verify /health and visually check the fixture demo. Keep Render configuration, limits and submission text current.