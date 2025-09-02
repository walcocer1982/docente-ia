# Repository Guidelines

## Project Structure & Module Organization
- app/: Next.js App Router (pages and API), e.g., `app/api/engine/turn/route.ts`.
- src/: core code
  - ai/: prompts, agents, tools, tracing
  - engine/: evaluator, sequencer, hints, planner, runner, flow
  - components/, hooks/, lib/, session/, schema/
  - pages/: legacy pages (avoid adding new code here)
- test/: Vitest specs (`*.spec.ts`, `*.spec.tsx`).
- public/, docs/ (see `docs/AGENTS_*` for design/architecture).

## Build, Test, and Development Commands
- `npm run dev`: Next.js dev server on port 3001.
- `npm run build`: Production build.
- `npm start`: Serve production on port 3000.
- `npm run lint`: ESLint (Next config).
- `npm test`: Run Vitest.
- `npm run type-check`: TypeScript type check.
- `npm run chat-demo` / `npm run chat-nose`: Run TS scripts via `tsx`.
- `npm run clean`: Remove `.next`, `node_modules`, reinstall.

## Coding Style & Naming Conventions
- Language: TypeScript (strict). Indentation: 2 spaces.
- Components: PascalCase (`EngineChatLayout.tsx`). Modules: kebab-case or domain folders.
- Exports: prefer named exports; colocate small helpers with modules.
- Paths: use `@/…` alias for imports from `src`.
- Linting: fix all issues to pass `next lint`. Keep formatting consistent (Prettier not enforced here).

## Testing Guidelines
- Framework: Vitest (+ `@vitest/ui` available).
- Location: `test/` for all specs.
- Naming: `*.spec.ts` (logic) and `*.spec.tsx` (UI).
- Run: `npm test` (optionally `npx vitest --ui`). Target critical paths in `src/engine` and `src/ai`.

## Commit & Pull Request Guidelines
- Commits: Prefer Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`). Spanish or English are fine; be consistent and specific.
- PRs: include summary/scope, linked issues, screenshots for UI changes, test plan (commands + results), and any env/config changes.

## Security & Configuration
- Secrets in `.env.local` (do not commit). Typical: `OPENAI_API_KEY` for OpenAI usage.
- Engines: Node >= 18, npm >= 9. Review `next.config.js` and `vitest.config.ts` for build/test changes.

## Agent-Specific Notes
- Before changing `src/ai` or `src/engine`, review `docs/AGENTS_IMPLEMENTATION.md` and `docs/AGENTS_CONTRACTS.md` to align with existing contracts and guardrails.

