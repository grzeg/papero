# papero Project Instructions

This project was generated with `@vendure/create`.

## Workspace Layout

- Vendure backend: `apps/server`
- Next.js storefront: `apps/storefront` (shop routes in `src/app/(shop)`, Payload CMS admin in `src/app/(payload)`, config in `src/payload.config.ts`)
- Local Postgres: `npm run db:up` (root `docker-compose.yml`, databases `vendure` and `payload`)
- No customer accounts: the shop is guest checkout only. Do not reintroduce account or sign-in routes.
- Start both apps: `npm run dev`
- Start only the server: `npm run dev:server`
- Start only the storefront: `npm run dev:storefront`
- Backend custom code belongs in `apps/server/src/plugins`
- Backend runtime configuration is in `apps/server/src/vendure-config.ts`
- Backend static assets and email templates live in `apps/server/static`

## Language

- Write everything in the repo and on GitHub in English: code, comments, logs, CI job names, commit messages, branch names, PRs.
- Exception: shop copy for customers and the shop owner (i18n messages, Dashboard labels, validation messages) stays localized.
- Exception: `docs/` stays in Polish.

## Vendure Development

- Prefer implementing custom functionality as a Vendure plugin.
- Use `npx vendure add` to scaffold plugins, entities, services, API extensions, and job queues.
- Read environment variables in `vendure-config.ts` and pass values into plugins through `Plugin.init()` options.
- Create job queues in `onModuleInit()` or `onApplicationBootstrap()`, then reuse the queue when adding jobs.
- Pass `RequestContext` to Vendure services and `TransactionalConnection` methods when it is available.
- Do not commit `.env` values or generated runtime data.
- Do not use `dbConnectionOptions.synchronize: true` for production data.

## Commands

- Start development: `npm run dev`
- Build: `npm run build`

## Quality Checks

- Run `npm run build` after changing backend code.
- Run `npm run lint`, `npm run check-types` and `npm test` from the repo root before opening a PR.
- Run targeted tests for the package or feature you changed.
