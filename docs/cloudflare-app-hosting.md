# The game on Cloudflare (app.surrendergame.app)

Status: **live since 2026-12-30.**

A Cloudflare Worker with static files (`workers/app/`) serves the game at https://app.surrendergame.app. It is the same tested build that GitHub Pages gets. The bare domain, surrendergame.app, is left for the marketing site.

## One-time setup

Done on 2026-12-30. Kept for the next time a token is needed.

1. In Cloudflare, open **My Profile → API Tokens → Create Token** and use the template **Edit Cloudflare Workers**. Limit it to the account and to the zone `surrendergame.app`.
2. In this repository, open **Settings → Secrets and variables → Actions → Secrets**. Add `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID`.
3. On the **Variables** tab, add `CLOUDFLARE_APP_DEPLOY` with the value `on`.
4. Run the **Integration checks** workflow on `main`, or merge anything to `main`.

**Done when** https://app.surrendergame.app/ starts the game and shows the new commit above the playfield.

The first deploy creates the Worker, its DNS record and its certificate (`custom_domain: true`).

## What to know first

- **Saved values do not carry over.** Browsers keep the high score, sound setting and Tune values per address (`src/save.ts`), so the new address starts empty.
- **GitHub Pages keeps publishing** beside it, at https://meadestreet.github.io/surrender/. `dev-preview` playtests go there too, so that address shows whichever was published last. The address from before the repository moved, funkatron.github.io/Shmup, no longer works.

## How a deploy runs

The `cloudflare` job in `.github/workflows/integration-check.yml` runs after `verify` on every push to `main`. It takes the `surrender-preview` artifact, which the smoke test has flown, and runs `wrangler deploy`. A failed check stops the deploy.

`dev-preview` playtests (`playtest.yml`) go to GitHub Pages only.

## Turning it off

Delete the variable `CLOUDFLARE_APP_DEPLOY` to stop deploys. To take the address down, delete the Worker `surrender-app` in Cloudflare; its DNS record goes with it.
