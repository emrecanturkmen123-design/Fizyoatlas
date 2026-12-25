# Cloudflare deployment

Public URL: https://atlas.fizyoatlas.workers.dev

The React/Three.js app and model files are deployed as Cloudflare Worker static assets. The API uses the `fizyo-atlas-study` D1 database. `wrangler.jsonc` is the external hosting configuration; the existing Sites build remains separate.

## Current source update

The V59 interface updates are included: separate muscle-card and model-tool panels on wide screens, a single panel with a return action on narrower screens, and a visible muscle-transparency control. This update also includes the integrated muscle card, guided comparisons, hand/finger motions, motion explanations, adjustable panel widths and persistent guest drafts from the latest Sites source.

The D1 binding is preserved. Model geometry is unchanged by this source update.

## Build and deploy

```sh
npm ci
npm run check
node --import ./scripts/register-ui.mjs scripts/validate-cloudflare-auth.mjs
npm run build:cloudflare
npx wrangler deploy --config wrangler.jsonc
```

Authenticate Wrangler securely on your computer before deploying. Never commit API tokens or upload-session tokens. The first deployment was performed through the connected Cloudflare API; future GitHub pushes do not automatically deploy until a build integration is configured.

## Account sign-in: Google (optional)

The atlas and all guest study features work without sign-in. `server/google-auth.ts` adds an optional "Google ile giriş yap" (OpenID Connect authorization code flow with PKCE, `state` and `nonce`; scope `openid email`).

- Active only while `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and the `DB` binding exist. Without them `/api/session` reports no `login`, so every sign-in link stays hidden, and `/auth/login` answers 503 with an explanation.
- Store both keys as Worker **secrets**, never in `wrangler.jsonc` or the repository: `npx wrangler secret put GOOGLE_CLIENT_ID`, `npx wrangler secret put GOOGLE_CLIENT_SECRET`. Secrets survive `wrangler deploy`; removing them hides sign-in again.
- Redirect address registered at Google: `https://atlas.fizyoatlas.workers.dev/auth/callback` (exact match).
- The account key is `google:` + Google's `sub`. The e-mail address and Google's tokens are never stored or logged, and no account is ever matched by e-mail.
- Sessions live in `auth_sessions` as a SHA-256 hash of the cookie, for 30 days. `PUT /api/account/logout` ends this device's session; deleting the account data ends all of them.
- Guest records are added to an account only when the student asks (`app/guest-import.ts`, `PUT /api/learning/import`); account records win and the browser copy stays.

Order of a first release: apply `drizzle/0006_google_uyelik.sql`, deploy, then add the two secrets.

### Alternative: Cloudflare Access

The earlier Access adapter in `server/auth.ts` still works when `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` are set and the Google keys are not (free for up to 50 users). Protect ONLY `/auth/login`, and rewrite `server/privacy-page.ts` first: it describes the Google sign-in. If both are configured, Google is used and Access tokens are ignored.

External deployments ignore all `oai-authenticated-*` request headers. The Sites build keeps its own managed sign-in and never activates Google. Existing Sites account data has NOT been migrated; it remains at the previous site.

## Database

The first six Drizzle SQL migrations were applied to the D1 database during setup, without a wrangler ledger: `wrangler d1 migrations apply` would replay them and fail. Run only the new file:

```sh
npx wrangler d1 execute fizyo-atlas-study --remote --file drizzle/0006_google_uyelik.sql
```

## Verification

- TypeScript check and production build.
- Wrangler deployment dry run.
- Existing SQLite-backed learning API validation.
- Cloudflare auth signature/issuer/audience/expiry, spoofed-header and redirect checks.
- Google sign-in with a stand-in for Google: `scripts/validate-google-auth.mjs`, `scripts/validate-guest-import.mjs`. A real Google account has not been tried.
- Live browser: atlas shell and study navigation load on the Cloudflare URL.
- The cloud test browser reports `GL_RENDERER = Disabled`; the actual 3D render could not be visually verified.

This deployment does not itself certify 3D motion accuracy or WebGL rendering on every browser.
