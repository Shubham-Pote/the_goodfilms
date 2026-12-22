<h1 align="center"><a href="https://the-goodfilms.onrender.com/"><img src=".github/assets/marquee.webp" width="100%" alt="The Good Films"></a></h1>

<p align="center"><strong>Great stories. One screen. Your next watch.</strong></p>

<p align="center">
  <a href="https://the-goodfilms.onrender.com/"><img src=".github/assets/ticket-open.webp" width="166" alt="Open The Good Films"></a>
  <a href="#find-your-next-watch"><img src=".github/assets/ticket-catalog.webp" width="166" alt="Explore catalog"></a>
  <a href="#local-development"><img src=".github/assets/ticket-local.webp" width="166" alt="Run locally"></a>
  <a href="#architecture"><img src=".github/assets/ticket-architecture.webp" width="166" alt="Architecture"></a>
</p>

<p align="center">
  <a href="https://the-goodfilms.onrender.com/"><picture>
    <source media="(max-width: 600px) and (prefers-reduced-motion: reduce)" srcset=".github/assets/movies-mobile.webp">
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/assets/movies.webp">
    <source media="(max-width: 600px)" srcset=".github/assets/tour-mobile.webp">
    <img src=".github/assets/tour.webp" width="100%" alt="Open The Good Films. The tour moves from the movie shelves to Interstellar’s details and a search for Dune.">
  </picture></a>
</p>

**Try the [demo](https://the-goodfilms.onrender.com/)** with username `test` and password `test123`. Press <kbd>/</kbd> to search for *Interstellar*, then open the poster to see the cast and runtime.

<p align="center">
  <img src=".github/assets/divider-clapper.webp" width="440" alt="">
</p>

## Find your next watch

<p align="center">
  <a href="https://the-goodfilms.onrender.com/?tab=movies"><img src=".github/assets/catalog-movies.webp" width="240" alt="Movies — Browse films by genre or popularity."></a>
  <a href="https://the-goodfilms.onrender.com/?tab=tv"><img src=".github/assets/catalog-tv.webp" width="240" alt="TV Shows — See what’s airing today."></a>
  <a href="https://the-goodfilms.onrender.com/?tab=anime"><img src=".github/assets/catalog-anime.webp" width="240" alt="Anime — Browse genres and top picks."></a>
</p>

<p align="center">
  <img src=".github/assets/divider-film.webp" width="440" alt="">
</p>

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset=".github/assets/details-mobile.webp">
    <img src=".github/assets/details.webp" width="100%" alt="Behind the title — Check the cast and runtime, then find another film with More Like This.">
  </picture>
</p>

For a series, choose a season and switch between episode cards and a list.

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset=".github/assets/resume-mobile.webp">
    <img src=".github/assets/resume.webp" width="100%" alt="Continue Watching — Pick up a film or episode where you left off in the same browser profile.">
  </picture>
</p>

Return to **Home** for **Continue Watching**. Clearing site data removes your progress. Signing in on another device won’t bring it over.

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset=".github/assets/live-mobile.webp">
    <img src=".github/assets/live.webp" width="100%" alt="Live events — Watch an event in progress or check the upcoming schedule.">
  </picture>
</p>

Open [Live](https://the-goodfilms.onrender.com/live) to switch between **Live now**, **Upcoming** and **Past events**. Administrators can create events and add HLS or DASH streams at `/admin/live`.

<p align="center">
  <img src=".github/assets/divider-ticket.webp" width="440" alt="">
</p>

## Inside the app

<details>
<summary><strong>Desktop catalog and film details</strong></summary>

<p align="center">
  <img src=".github/assets/movies.webp" width="100%" alt="Popular movies and genre selector">
  <img src=".github/assets/film.webp" width="100%" alt="Interstellar synopsis, cast and runtime">
</p>

</details>

<details>
<summary><strong>Mobile catalog and film details</strong></summary>

<p align="center">
  <img src=".github/assets/movies-mobile.webp" width="45%" alt="Movie shelves and genre filter on a phone">
  <img src=".github/assets/film-mobile.webp" width="45%" alt="Interstellar details and watch controls on a phone">
</p>

</details>

The previews use sample listings. The app gets catalog information and artwork from [TMDB](https://www.themoviedb.org/). Playback depends on available streaming sources.

<p align="center">
  <img src=".github/assets/divider-projector.webp" width="440" alt="">
</p>

## Local development

Use [Bun](https://bun.com/) 1.3.14 or newer, a running [PostgreSQL](https://www.postgresql.org/) instance and a [TMDB v3 API key](https://www.themoviedb.org/settings/api). Create an empty database named `the_goodfilms` for development.

### 1. Configure the API

```sh
git clone https://github.com/Shubham-Pote/the_goodfilms.git
cd the_goodfilms/Server
bun install --frozen-lockfile
bun run build
bun -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

For a new checkout, copy [Server/.env.example](Server/.env.example) to `Server/.env`. In PowerShell use `Copy-Item .env.example .env`. On macOS or Linux use `cp .env.example .env`. Preserve an existing `.env` when upgrading.

| Server variable | Value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL for the development database. Replace the example username and password. |
| `JWT_SECRET` | Legacy signing secret. Still used as a fallback when `BETTER_AUTH_SECRET` is unset. Kept so existing `.env` files continue to boot. |
| `BETTER_AUTH_SECRET` | Random 32-byte secret for Better Auth. Changing it signs users out and invalidates pending OAuth links. |
| `BETTER_AUTH_URL` | Public origin of the API, for example `http://localhost:8080`. Must match the Google callback URL. |
| `FRONTEND_URL` | Frontend origin trusted for cookie requests, for example `http://localhost:3000`. |
| `FRONTEND_ORIGINS` | Optional comma-separated list of extra trusted frontend origins. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth web client credentials. Leave blank to disable Google sign-in. |
| `RESEND_API_KEY` / `EMAIL_FROM` | Optional Resend credentials for verification and password-reset emails. Without them, development prints email links to the API console. |
| `TMDB_API_KEY` | TMDB v3 key for catalog and search requests. Without it, the catalog returns HTTP 503. |
| `PORT` | Defaults to `8080`, the address the local client uses. |

After pulling the Better Auth migration, existing browser sessions are signed out once. Old accounts keep their username, password, avatar, description and role, and continue to sign in with the same credentials.

### Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an OAuth client of type **Web application** and configure the consent screen.
2. Add the authorized redirect URI for each environment:
   - Local API: `http://localhost:8080/api/auth/callback/google`
   - Production (when the frontend proxies `/api/*`): `https://<frontend-host>/api/auth/callback/google`
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `Server/.env`, and set `BETTER_AUTH_URL` to the matching public origin.
4. Restart the API. **Continue with Google** appears on the sign-in and sign-up screens.

Existing username accounts have no email, so Google is never matched to them automatically. To connect Google to an existing account, sign in with the username and password first, open **Profile** from the header, and choose **Connect Google**. New Google accounts start without a password.

### 2. Start the API

Confirm that `DATABASE_URL` points to the new development database. From `Server/`, apply the checked-in migrations and start the API.

```sh
bun run db:migrate
bun run dev
```

Open <http://localhost:8080/> for the health message. Check <http://localhost:8080/api/catalog/trending/all/day> for catalog results.

### 3. Start the client

In another terminal, run these commands from the repository root.

```sh
cd Client
bun install --frozen-lockfile
bun run dev
```

Open <http://localhost:3000/signup> and create a local account. The demo account is only available on the hosted site.

The client needs no local environment file by default. For a different API address, copy [Client/.env.example](Client/.env.example) to `Client/.env`, set `BUN_PUBLIC_API_BASE_URL` to the API origin without `/api`, and restart the client. Public variables are visible in the browser.

In production, leave `BUN_PUBLIC_API_BASE_URL` unset so the browser calls `/api/*` on its own origin. `Client/vercel.json` and the Bun server in `Client/src/index.ts` forward those requests to the API, which keeps the Better Auth session cookie first-party. Set `API_UPSTREAM_URL` on the Bun server when the API is not `https://the-goodfilmsbe.onrender.com`. Session cookies are `HttpOnly`, so authentication flows must use the proxied origin rather than calling a different site directly.

### Sign-in and profile

Accounts are managed by [Better Auth](https://www.better-auth.com/) with database-backed sessions in `HttpOnly` cookies. Username/password sign-in and Google sign-in share one session system.

- **Profile** opens from the avatar or name in the header (and from the mobile menu) at `/profile`.
- Users can edit their display name, description and gender, change their password, add or change an email, and connect Google.
- Accounts created with only a username use a private `@users.invalid` placeholder address that is never shown as a real email. Add a real email from Profile to use recovery.
- Watch progress remains browser-local and is not affected by signing in or out.

### Upgrading an existing deployment

1. Set `TMDB_API_KEY` on the API host. Keep the existing `JWT_SECRET` and explicit host port to preserve routing.
2. Add `BETTER_AUTH_SECRET` (random 32 bytes), `BETTER_AUTH_URL`, `FRONTEND_URL`, and the Google OAuth credentials to the API host. `BETTER_AUTH_URL` and `FRONTEND_URL` must be the real HTTPS origins.
3. In `Server/`, run `bun run build` to generate Prisma Client. Back up the database, then run `bun run db:migrate` separately against the intended database during release. The `add_better_auth` migration keeps every user ID, role, avatar, description and bcrypt hash, copies hashes into Better Auth credential accounts, and refuses to run if usernames collide after lowercase normalization.
4. Deploy the API first. Old browser tokens stop being accepted, so users sign in once again with their existing credentials.
5. Deploy the client so `/api/*` is served from the frontend origin (Vercel rewrite or Bun proxy). Remove any direct cross-origin `BUN_PUBLIC_API_BASE_URL` value from the client build, and register the production Google callback URL as `<frontend-origin>/api/auth/callback/google`.
6. Keep the legacy `User.password` column for at least one release before dropping it in a separate cleanup migration.

## Architecture

The React client requests metadata through the Express API at `/api/catalog`. The API adds the TMDB key and handles accounts, playback requests and live events. Browsers load artwork directly from TMDB?s image CDN.

<details>
<summary><strong>Where to find the code</strong></summary>

- [Client routes](Client/src/App.tsx) connect the catalog, title pages, players and account screens. Bun serves the React app with Tailwind CSS and GSAP.
- [Player](Client/src/components/ShakaPlayer.tsx) integrates Shaka Player. [Continue Watching](Client/src/pages/Landing.tsx) reads playback progress from local storage.
- [API routes](Server/src/routes) group profile, movie requests, live events and stream proxying. [Better Auth](Server/src/auth.ts) handles authentication at `/api/auth/*`. [Middleware](Server/src/middlewares/authMiddleware.ts) resolves the Better Auth session and checks administrator roles.
- [Prisma schema](Server/prisma/schema.prisma) defines PostgreSQL records for users, Better Auth sessions/accounts, live events and their streams.

</details>

## Checks

| Directory | Command | What it checks |
| --- | --- | --- |
| `Client/` | `bun run build` | Builds the production bundle in `dist/`. |
| `Server/` | `bun run db:validate` | Checks the Prisma schema. |
| `Server/` | `bun run build` | Generates Prisma Client. |
| `Server/` | `bun test` | Checks catalog routing and credential handling with a simulated upstream. |

These checks leave the database unchanged.

For a local smoke test, sign in, search for a film, open its details and check the **Upcoming** tab under **Live**. An empty schedule is expected on a fresh database.

<p align="center">
  <img src=".github/assets/divider-popcorn.webp" width="440" alt="">
</p>

<p align="center">
  <a href="https://the-goodfilms.onrender.com/"><img src=".github/assets/end-credits.webp" width="100%" alt="The credits roll. Another story awaits. Open The Good Films."></a>
</p>
