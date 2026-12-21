# Contributing to The Good Films

Start with the [local development instructions](README.md#local-development). Use a development PostgreSQL database and configure API credentials on the server. Work in `Client/` for the web interface and `Server/` for authentication, catalog, live events, and other API behavior.

Keep changes focused and include the reason for each change in the pull request. Leave existing demo accounts, deployments, and live data untouched when testing locally.

## Local checks

| Directory | Checks |
| --- | --- |
| `Client/` | `bun install --frozen-lockfile`, `bun run build` |
| `Server/` | `bun install --frozen-lockfile`, `bun run db:validate`, `bun run build`, `bun test` |

The existing server catalog test uses a simulated upstream. For UI changes, exercise the relevant catalog, search, title, or playback route and include desktop and narrow-viewport observations when relevant.

- Keep the lockfile current when you change dependencies.
- Keep `.env` files, credentials, and generated browser traces out of commits.
- Include focused coverage for regressions and describe any checks that you could not run.
- For changes involving migrations, describe the required rollout and verification in the pull request.
