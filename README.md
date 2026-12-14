<h1 align="center">The Good Films</h1>

<p align="center">Find a film for tonight, pick up a series where you left off, or tune in to a live event.</p>

<p align="center">
  <a href="https://the-goodfilms.onrender.com/"><strong>Open The Good Films</strong></a> ·
  <a href="#find-your-next-watch">Explore the catalog</a> ·
  <a href="#local-development">Run locally</a> ·
  <a href="#architecture">Architecture</a>
</p>

<p align="center">
  <a href="https://the-goodfilms.onrender.com/"><picture>
    <source media="(max-width: 600px) and (prefers-reduced-motion: reduce)" srcset=".github/assets/home-mobile.webp">
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/assets/home.webp">
    <source media="(max-width: 600px)" srcset=".github/assets/tour-mobile.webp">
    <img src=".github/assets/tour.webp" width="100%" alt="Open The Good Films. The tour moves from Interstellar in the spotlight to the movie shelves and film details.">
  </picture></a>
</p>

**Try the [demo](https://the-goodfilms.onrender.com/)** with username `test` and password `test123`. Press <kbd>/</kbd> to search for *Interstellar*, then open the poster to see the cast and runtime.

## Find your next watch

| Browse the shelves | Open a title |
| :--- | :--- |
| ![Popular movies in a horizontal row with a genre selector](.github/assets/movies.webp) | ![Interstellar with its synopsis, genres and runtime](.github/assets/film.webp) |
| Filter **Movies** by genre, see what’s airing today in **TV Shows**, or browse **Anime** by genre and rating. | Check the cast and **More Like This**. For a series, choose a season and switch between episode cards and a list. |

<details>
<summary><strong>See the catalog on a phone</strong></summary>

<p align="center">
  <img src=".github/assets/movies-mobile.webp" width="40%" alt="Movie shelves and genre filter on a phone">
  <img src=".github/assets/film-mobile.webp" width="40%" alt="Interstellar details and watch controls on a phone">
</p>

</details>

The previews use sample listings. The app gets catalog information and artwork from [TMDB](https://www.themoviedb.org/). Playback depends on available streaming sources.

### Continue watching

Return to **Home** to reopen a film or episode from **Continue Watching**. Progress stays in the current browser profile. Clearing site data removes it, and signing in on another device won’t bring it over.

### Live events

Open **Live** to switch between **Live now**, **Upcoming** and **Past events**. Administrators can create events and add HLS or DASH streams at `/admin/live`.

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

<p align="center"><a href="https://the-goodfilms.onrender.com/"><strong>Open The Good Films</strong></a></p>
