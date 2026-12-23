# smartfinance-web

The SmartFinance AI web application: Next.js (App Router) + TypeScript, Hebrew (RTL) and English (LTR)
via `next-intl`, Supabase Auth, and the typed API client `@smartfin-ai/sdk`. Deployed on Vercel.

Part of the [SmartFinance AI](https://github.com/smartfin-ai) organization.
Main project document: [smartfinance-api README](https://github.com/smartfin-ai/smartfinance-api#readme).

Owner: **Nisan** (frontend architecture, design system, product screens, SDK/Realtime integration,
accessibility, i18n, environments and CI wiring).

## What lives here (and what does not)

| Here | Not here |
|---|---|
| Screens, forms, navigation, design system, translations, Supabase Auth session, SDK calls, Realtime refresh | Business rules and money math (→ `core`, `api`), API models (→ `packages`), direct database access |

The browser never talks to PostgREST directly for business data: all reads and writes go through the SDK
to the API, which enforces permissions. Supabase is used from the browser only for **Auth** and
**Realtime** (change notifications).

## Folder structure

```
src/app/[locale]/            locale-prefixed routes (he default, en)
  layout.tsx                 <html lang dir> + NextIntlClientProvider
  page.tsx                   landing and install action
  demo/page.tsx              public dashboard with sample data
  privacy/page.tsx           privacy policy (text in messages/*.json, version in src/lib/privacy.ts; PrivacyGate asks accounts with no recorded consent)
  login/page.tsx             email/password, sign-up, reset, Google (LoginForm)
  launch/route.ts            installed app entry, routed by session
  update-password/page.tsx   finishes password recovery
  invite/[token]/page.tsx    accepts a workspace invitation
  accessibility/page.tsx     accessibility statement; contact details and review date in src/lib/accessibility.ts
  (app)/layout.tsx           protected area: requires a session, header with locale switcher + sign out
  (app)/dashboard/page.tsx   workspace selection and onboarding
  (app)/w/[workspaceId]/    overview, ledger, planning, recurring, reports, Copilot, alerts and activity
src/app/manifest.ts             Chromium web app identity, launch URL and icons
src/app/auth/callback/route.ts   OAuth / magic-link code exchange
src/i18n/                    routing (locales, direction) + request config (messages)
src/proxy.ts                 next-intl locale routing + Supabase session refresh
src/lib/supabase/            browser / server / middleware clients
src/lib/api.ts, api-client.ts    SDK client factories (server and browser) that forward the Supabase JWT
public/sw.js                 network navigation with localized offline fallback
messages/he.json, en.json    all display text, including insight message keys and default category names
scripts/check-i18n.mjs       fails on key mismatch or hard-coded Hebrew in src/ (runs as `npm test`)
```

## Rules

- **No hard-coded display text** in components; every string is a key in both `messages/*.json`.
  `npm test` enforces this.
- `locale` and `dir` are set once on `<html>`; components use CSS logical properties
  (`margin-inline`, `padding-block`, …). Numbers, dates and currency go through `next-intl`'s formatter.
- Amounts arrive from the API as decimal strings; format them, never do arithmetic in the browser.
- API errors are `ApiError` instances with a stable `code`; map codes to `errors.*` keys.

## Preview of a pull request

`.github/workflows/preview.yml` deploys every pull request from this repository to Vercel. The pull request shows
the link ("View deployment"). Previews are open only to people signed in to the Vercel team.

- **A preview works on the live data.** It uses the production API and Supabase project, so changes made in it are real.
- Each pull request uses one of five fixed addresses, `smartfinance-web-preview-1` to `-5.vercel.app`, chosen by its
  number. Two open pull requests whose numbers differ by a multiple of 5 share an address, and the latest push wins.
- Sign-in works because each address is listed in the Supabase redirect URLs and in `CORS_ORIGINS` of
  smartfinance-api. They are exact addresses on purpose: a wildcard on `vercel.app` could match a stranger's site.

## Browser security

- `src/proxy.ts` sends a Content-Security-Policy on every page. Pages rendered per request (sign-in, profile,
  workspaces) use a nonce; prerendered public pages allow inline scripts. A new per-request route must be added
  to `perRequest` in `src/lib/csp.ts`; a new external host must be added to the policy there.
- `next.config.ts` sets the other security headers.
- Session cookies are `Secure` in production. Changing the password signs out all other sessions.
- A new password is checked against the free Pwned Passwords list through `/api/password-range`. Only the first 5
  characters of its SHA-1 hash are sent, and the check is skipped if the list is unavailable. This is a form check, not
  server enforcement: the Supabase setting that enforces it needs a paid plan.

## Accessibility

The target is Israeli Standard 5568 part 1 at level AA (WCAG 2.0), as regulation 35A of the service accessibility
regulations requires. The site also passes the automated WCAG 2.1 AA rules.

- Every page exports `generateMetadata = pageTitle(namespace, key)` and has one `<main id="main-content" tabIndex={-1}>`.
- The locale layout renders the skip link and the accessibility menu. Menu choices are stored in the browser under
  `sf-display` and applied as `<html data-display>`; the styles are at the end of `globals.css`.
- Forms that disable themselves while saving call `useFocusReturn(busy)`, so keyboard focus is not lost.
- `e2e/accessibility.spec.mjs` runs axe on public and workspace pages. Automated rules cover part of the standard:
  test with a screen reader too, then update the statement text and its review date.

## Requirements

Node ≥ 20 (CI uses 22), a token with `read:packages` to install the SDK from GitHub Packages.

## Local development

```bash
cp .env.example .env.local           # API URL + Supabase URL/anon key
export NODE_AUTH_TOKEN=<read:packages token>    # Windows: $env:NODE_AUTH_TOKEN="..."
npm install                          # first install after the SDK is published creates package-lock.json
npm run dev                          # http://localhost:3000/he
npm run lint && npm run typecheck && npm test && npm run build
```

Open `http://localhost:3000/he/demo` to view the dashboard with sample data. In a regular Chrome
profile, open the site and use its install button or Chrome’s install action. The installed window
opens at sign-in or the workspace dashboard according to the session. The service worker caches
the two public offline pages. Workspace data is fetched from the API when online.

Until `@smartfin-ai/sdk@0.1.0` is published, install it from the local build for development only:
`npm install ../smartfinance-packages/sdk/smartfin-ai-sdk-0.1.0.tgz --no-save`
(never commit a `file:` dependency; the lockfile is created from the published package).

## End-to-end checks

Run `npx playwright install chromium` once, then `npm run test:e2e`. The suite builds a production
bundle with loopback-only test services for Auth and the workspace API. It uses ports 3730 and 54329.
Run it separately from development or other builds that use the same .next directory. Rebuild with
the intended environment before serving a real workspace.

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Vercel (per environment), `.env.local` | API origin, e.g. `https://api-test.…` |
| `NEXT_PUBLIC_SUPABASE_URL` | same | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same | public anon key (RLS protects data) |
| `NODE_AUTH_TOKEN` | Vercel build, CI, local shell | installs the private SDK |

Supabase Auth → URL configuration must list `https://<domain>/auth/callback` for every Vercel
environment (and `http://localhost:3000/auth/callback`).

## Deployment (Vercel)

Create a Next.js project in Vercel and set the variables above for Production. In GitHub, set
the repository secret `VERCEL_TOKEN` and variable `VERCEL_PROJECT_ID`. Give this repository
read access to the private `@smartfin-ai` packages it uses.

The production workflow runs on pushes to `main` and can be started manually. It builds with
the GitHub Actions token for GitHub Packages and deploys the prebuilt output to Vercel.
Automatic Vercel Git deployments are disabled.

## CI

`.github/workflows/ci.yml` runs a locked install, lint, TypeScript, tests, the production build,
dependency audit, and gitleaks directly in this public repository.

## Related repositories

- [smartfinance-api](https://github.com/smartfin-ai/smartfinance-api) — main document, the API
- [smartfinance-packages](https://github.com/smartfin-ai/smartfinance-packages) — contract + SDK
- [smartfinance-core](https://github.com/smartfin-ai/smartfinance-core)
- [smartfinance-intelligence](https://github.com/smartfin-ai/smartfinance-intelligence)
- [github-workflows](https://github.com/smartfin-ai/github-workflows)
