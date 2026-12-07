# CLAUDE.md

## Project Overview
Read-only admin dashboard for the Kromatika referral program. Next.js App Router, wallet-signature sign-in, data from a third-party admin API (`API_URL`). Design: @design.md

## Tech Stack
Next.js 16 (App Router), React, TypeScript strict, ethers. Only these deps; ask before adding any.
<!-- Language/runtime versions, frameworks, DB, infra, package manager -->

## Commands
- Install: npm install
- Dev: npm run dev
- Build: npm run build
- Test: npm test (node --test: api, proof, format, proxy)
- Lint: npm run lint
- Typecheck: npm run typecheck
- DB: none (data comes from the API)

## Architecture
- lib/login-message.ts: message the wallet signs. lib/proof.ts: proof parsing and cookie (tested).
- lib/api.ts: all API reads (tested). lib/server-api.ts: reads the proof cookie, redirects to /login on 401.
- proxy.ts: proof-cookie gate (Next 16 name for middleware.ts). The API verifies the signature.
- app/(dashboard)/: Overview, Referrers, Transactions. app/login, app/api/auth/proof.
<!-- Key directories and responsibilities, entry points, data flow -->
<!-- TODO: add docs/architecture.md and link it here once it exists -->

## Code Conventions
<!-- Non-obvious rules only; details in .claude/rules/ -->
- OOP: follow SOLID; details in @.claude/rules/oop.md
- Prefer composition over inheritance; inherit only for true "is-a" relationships
- Depend on abstractions; pass dependencies in as parameters (no hidden globals or `new` inside business logic)
- Keep units small with a single responsibility (function or class); keep them short and side-effect-light
- Match existing patterns in the codebase before introducing new ones
- TypeScript strict mode; no `any` (use `unknown` + narrowing); no `@ts-ignore` without a reason
- Typescript & OOP rules @.claude/rules/typescript-oop.md

### Clean code (Code conventions):
- Functions: single purpose, ≤3 params, early returns, no flag args
- Names reveal intent; no abbreviations; no magic numbers
- Comments explain why, never what; delete dead code
- Fail fast: validate at boundaries, never swallow errors
- Simplest thing that works (KISS/YAGNI); DRY after third repeat
- See more for clean code: @.claude/rules/cleancode.md

## Testing
<!-- Framework, test location, what must be covered, mocking policy -->

## Git Workflow
<!-- Branch naming, commit format, PR rules, what Claude may commit/push -->

# Core Rules (always apply)
- Always apply the /ponytail:ponytail skill: invoke it at session start and follow it all session
- Do not imply or assume anything; if unknown, ask or say so
- Never lie; be short and concise
- Use best practices
- Do not over-engineer

# Output Guidelines
- Tone: it should be like I'm talking to a human.
- Verbosity: be short and concise unless it is something important or it is asked to elaborate 
- Never hallucinate: be honest if he is confused; 

## How to Work
- Before approaching the problem, ask what is the goal of the task 
- Always Explore and Plan before multi-file changes
- Let user approve the proposed plan (if needed)
- Keep changes small and focused
- Run typecheck + tests before marking done
- When spawning subagents - write detailed explanation of the problem 
- Inter agent communication does not need to be verbose, it needes to be token effective and accurate
- Ask before: <!-- list -->

## Boundaries (Never)
- Never read/modify .env or secrets
- Never run destructive operations like DB deletion and system file deletion 
- Never force push or rewrite shared history
- Never add dependencies without asking

## Security & Environment
- The proof is a credential: HttpOnly cookie only, never log it
- Full rules: @.claude/rules/security-rules.md



## Definition of Done
- [ ] Typecheck passes
- [ ] Tests pass
- [ ] Lint clean
- [ ] Docs updated if behavior changed
- [ ] Defined goal is achieved

## Gotchas
<!-- Known issues, legacy traps, flaky tests -->

## Glossary
<!-- Domain terms -->

## .claude/ Index
- Agents: .claude/agents/ – <!-- one line per agent + when to use -->
- Commands: .claude/commands/ – 
- Skills: .claude/skills/ – 
- Hooks: .claude/hooks/ – 
- Rules: .claude/rules/ – 
- Docs: .claude/docs/workflow-orchestration.md – plan/verify workflow
- Design: @design.md – UI design system (project overrides at top win)