# Morrow Writing Studio

Morrow is an AI-assisted writing studio that helps people shape a blog brief, choose a consistent writing voice, and turn ideas into polished content.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/blog-writer` — the user-facing writing studio
- `artifacts/api-server` — shared API service
- `lib/api-spec/openapi.yaml` — API contract source of truth
- `lib/db/src/schema` — database schema

## Architecture decisions

- The first writing flow is client-first so users can shape a brief and persona library without waiting on AI or account setup.
- Briefs and personas currently persist locally in the browser; server persistence can be introduced when accounts and collaboration are added.

## Product

- The first slice captures article inputs including keywords, audience, language, reading level, tone, content type, brand, and target length.
- Users can create, select, edit, and delete reusable fictional writing personas.
- The next product stages are outline approval and a full writing workspace.

## User preferences

- Build the product in focused slices, starting with the article brief and reusable persona library.

## Gotchas

- Run `pnpm --filter @workspace/blog-writer run typecheck` for the frontend package.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
