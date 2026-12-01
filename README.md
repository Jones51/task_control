# Task Control

Team task tracking with AI-generated insights, built with Next.js 16, React 19, TypeScript,
Tailwind CSS 4 and Supabase.

> **v2 is being rebuilt on the `develop` branch by a team of AI agents.** The plan, specs and model
> assignment are in [`docs/BACKLOG.md`](docs/BACKLOG.md); progress is recorded in
> [`docs/agentic-log.md`](docs/agentic-log.md). The full README lands with task T14.

## Local setup

```bash
cp .env.example .env.local   # fill in your Supabase URL and publishable key
npm install
npm run dev                  # http://localhost:3000
```

Checks: `npm run typecheck && npm run lint && npm test && npm run build`.
