# @super-review/web

The marketing site for [Super Review](../desktop), plus the small backend the
desktop app relies on: release downloads, the auto-update feed, and in-app
feedback (stored in Convex and posted to Discord). Built with SvelteKit +
Tailwind v4 (Vercel adapter); Convex functions live in `src/lib/convex/`.

## First-time dev setup

From the repo root:

```sh
# 1. Create your Convex dev project (writes PUBLIC_CONVEX_URL into .env.local)
pnpm --filter @super-review/web exec convex dev --once

# 2. Generate secrets and configure the releases token and Discord bot.
#    Interactive, resumable, and it prints exactly what to do at each step.
pnpm setup:dev
```

`pnpm setup:dev` is **resumable**: re-run it any time and finished steps are
skipped; pass `--fresh` to redo them.

## Develop

From the repo root:

```sh
pnpm dev:web                                            # Convex + SvelteKit
SUPER_REVIEW_API_URL=http://localhost:5173 pnpm dev:desktop
```

## Build

```sh
pnpm --filter @super-review/web build
```

## Deploying

From the repo root:

```sh
pnpm setup:prod
```

`pnpm setup:prod` is the production counterpart to `setup:dev`. Same shape
(interactive, resumable, `--only <text>` to redo one thing), but it writes to
the three places a real deployment reads from:

| Target                      | Set with                            | Holds                                        |
| --------------------------- | ----------------------------------- | -------------------------------------------- |
| Convex **production** env   | `convex env set --prod`             | `FUNCTION_SECRET`, the Discord bot           |
| Convex **preview** defaults | `convex env default --type preview` | copied into each branch's preview deployment |
| **Vercel** project env      | `vercel env add <name> <target>`    | `CONVEX_DEPLOY_KEY`, `FUNCTION_SECRET`, ...  |

The Vercel project settings the build depends on:

| Setting                    | Value                                      |
| -------------------------- | ------------------------------------------ |
| Root Directory             | `apps/web`                                 |
| Include files outside root | **enabled** (`@super-review/ui` + `/core`) |
| Build Command              | `pnpm vercel:deploy`                       |
| Install Command            | `pnpm install`                             |

`pnpm vercel:deploy` is `convex deploy --cmd 'pnpm build'`, so the **Vercel
build is what pushes the Convex functions** using `CONVEX_DEPLOY_KEY`, and it
injects `PUBLIC_CONVEX_URL` into the build.

## How downloads work

The release artifacts ship under **stable, version-less filenames** (set in
[`apps/desktop/electron-builder.yml`](../desktop/electron-builder.yml) via
`dmg.artifactName` / `nsis.artifactName`):

- macOS (Apple silicon): `Super-Review-mac-arm64.dmg`
- Windows (x64): `Super-Review-win-x64.exe`

`ieedan/super-review` is a **private** repo, so the buttons link to
`/api/download/<os>`, which resolves the newest release asset with
`GITHUB_RELEASES_TOKEN` and redirects to GitHub's short-lived signed URL.
Installed copies update through `/api/update`, which proxies the same assets.
