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

Install [Bun](https://bun.com/), [Node.js](https://nodejs.org/) 22.12 or newer for Prisma, and [PostgreSQL](https://www.postgresql.org/). Create an empty development database and get a [TMDB API key](https://www.themoviedb.org/settings/api).

```sh
git clone https://github.com/Shubham-Pote/the_goodfilms.git
cd the_goodfilms
```

**1. Configure the API.** Create `Server/.env` before installing dependencies. Prisma reads the database URL during installation.

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/the_goodfilms
JWT_SECRET=replace_with_a_random_secret
PORT=8080
```

Replace the database credentials and generate a secret with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Keep the secret on the server. Set the port explicitly because the client expects `8080` and the API defaults to `3001`.

**2. Start the API** from the repository root. The server’s build command applies database migrations. Use the empty development database you created above.

```sh
cd Server
bun install --frozen-lockfile
bun run build
bun run start
```

Check that <http://localhost:8080/> returns the API health message.

**3. Start the client.** Create `Client/.env` with your TMDB key. Bun includes this value in the browser bundle.

```dotenv
BUN_PUBLIC_TMDB_API_KEY=your_tmdb_api_key
```

In a second terminal, run these commands from the repository root.

```sh
cd Client
bun install --frozen-lockfile
bun run dev
```

Open <http://localhost:3000/signup> and create a local account. The hosted demo account isn’t seeded into a new database.

## Architecture

The React client fetches movie and series metadata directly from TMDB. The Express API handles accounts, playback requests and live events.

<details>
<summary><strong>Where to find the code</strong></summary>

- [Client routes](Client/src/App.tsx) connect the catalog, title pages, players and account screens. Bun serves the React app with Tailwind CSS and GSAP.
- [Player](Client/src/components/ShakaPlayer.tsx) integrates Shaka Player. [Continue Watching](Client/src/pages/Landing.tsx) reads playback progress from local storage.
- [API routes](Server/src/routes) group authentication, movie requests, live events and stream proxying. [Middleware](Server/src/middlewares/authMiddleware.ts) checks JWTs and administrator roles.
- [Prisma schema](Server/prisma/schema.prisma) defines PostgreSQL records for users, live events and their streams.

</details>

## Checks

| Directory | Command | What it checks |
| --- | --- | --- |
| `Client/` | `bun run build` | Builds the production bundle in `dist/`. |
| `Server/` | `bun --bun run prisma validate` | Validates the Prisma schema without applying migrations. |

For a local smoke test, sign in, search for a film, open its details and check the **Upcoming** tab under **Live**. An empty schedule is expected on a fresh database.

<p align="center">
  <img src=".github/assets/divider-popcorn.webp" width="440" alt="">
</p>

<p align="center">
  <a href="https://the-goodfilms.onrender.com/"><img src=".github/assets/end-credits.webp" width="100%" alt="The credits roll. Another story awaits. Open The Good Films."></a>
</p>
