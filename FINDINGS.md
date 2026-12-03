# Findings

> 2026-12-03: the dashboard moved from MySQL and its own session to the third-party admin API. Items about SQL, the database and the old login (1, 2, 4, 5, 9, 12 and the replay shortcut) refer to removed code.

Combined from four reviews (change review, logic review, two full audits). Duplicates are merged.
Last audit: 2026-12-02. Re-audit found no new issues; line numbers corrected.
Load assumed: a handful of admins on one small server. Status of all items: **open** (nothing fixed yet).

## Must fix
None.

## Should fix

| # | Finding | Where | Fix |
|---|---------|-------|-----|
| 1 | DB traffic not encrypted (no TLS to RDS) | `lib/queries.ts:L66-76` | Add `ssl` with the RDS certificate to `createPool`; check the instance accepts it first. |
| 2 | Every DB error shows "Database not connected"; `?page=1e21` makes invalid SQL and shows the same banner | `lib/queries.ts:L143-151`, `lib/format.ts:L3-6` | `Number.isSafeInteger` in `parsePage`; change banner to "Database error. Showing default values." |
| 3 | Chart hides gaps: bars placed per returned row, so quiet days vanish | `components/DailyVolumeChart.tsx:L11-25` | Build every calendar day first to last, use 0 for missing days (~8 lines). |
| 4 | "Claimed" may show "Yes" for everyone if `hasClaimedFunds` is `BIT(1)` (Buffer is truthy) | `lib/queries.ts:L120-128`, `app/(dashboard)/referrers/page.tsx` | Select `hasClaimedFunds + 0 AS hasClaimedFunds`. |
| 5 | Transaction paging can skip or repeat rows if a hash is not unique; hash is also the React key | `lib/queries.ts:L132-140`, `app/(dashboard)/transactions/page.tsx` | If a unique `id` column exists, sort on it and use it as key. |
| 6 | No tests for `proxy.ts`, the login route or `parsePage`; `npm test` runs only `lib/auth.test.ts` | `proxy.ts`, `app/api/auth/login/route.ts`, `lib/format.ts` | One proxy test (page redirects, API 401, 3 public paths), ~8 asserts for `parsePage`, test script `node --test`. |
| 7 | Second git repo inside this one (`claude-code-starter-template/.git`); a commit would record an empty embedded repo | `claude-code-starter-template/` | Move it out of the project or add to `.gitignore` (your call; it is your source template). |
| 8 | `package.json`: `"private": "true"` is a string; no `engines` (tests need Node >= 22.18) | `package.json` | `npm pkg set private=true --json`; add `"engines": { "node": ">=22.18" }`. Needs approval: `settings.json` denies edits to `package.json`. |

## Nice to have

| # | Finding | Where | Fix |
|---|---------|-------|-----|
| 9 | Overview scans the whole `transaction` table on every load, no cache, pool of 2 | `lib/queries.ts:L84-104` | Wait for real table size; if slow, cache about 1 minute. |
| 10 | No security headers (framing, nosniff) | no `next.config` | `headers()` with `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`. |
| 11 | `npm audit`: 2 high (`ws` DoS via `ethers`); `ws` is not used by our code | `package-lock.json` | Leave; the fix downgrades to ethers 5. Re-check when ethers updates. |
| 12 | Login failure message is unhelpful (wrong `DASHBOARD_DOMAIN`, or plain `http` drops the Secure cookie) | `app/login/page.tsx` | Add hint: "Check DASHBOARD_DOMAIN and use https". |
| 13 | `CLAUDE.md` repeats security rules and asks for classes/constructor injection while the code is plain functions | `CLAUDE.md` | Keep one security block; cut or soften the class lines. |
| 14 | Generated/unused files: `AGENTS.md`, express/fastify/nestjs rules, example agent/command/hook notes | `AGENTS.md`, `.claude/` | `agentRules: false` in `next.config`, delete `AGENTS.md` and the unused files. |

Lean: about -600 lines (mostly docs/rules, findings 7, 13, 14), no dependencies.

## Decisions and shortcuts (not findings)
- Login can be replayed within the 5-minute nonce window (`shortcut:` comment in `lib/auth.ts`), per spec.
- `middleware.ts` is `proxy.ts` (Next 16 rename, same behavior).
- `loginMessage` takes a third argument, `domain`, because the client cannot read `DASHBOARD_DOMAIN`.
- Referrers count is `COUNT(DISTINCT eoaAddress)` on `referrer`.

## Not verified
- SQL, column names and types, and the `'CONFIRMED'` status value against a real database (none available).
- Wallet sign-in flow in a browser.
- Visual design.
- Any deploy setup (none exists).
