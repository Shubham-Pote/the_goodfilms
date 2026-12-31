import assert from "node:assert/strict";
import { chromium } from "playwright";

// Serve the production build with local fixtures so CI needs no accounts or API keys.
const browser = await chromium.launch({ channel: "chrome" });
const origin = "http://localhost:3099";
const title = { id: 13, name: "Example", media_type: "tv", poster_path: "/a.jpg", backdrop_path: "/b.jpg" };
try {
  for (const width of [1360, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 820 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(8000);
    const errors = [];
    const catalog = [];
    const film = { id: 100, title: "Example film", poster_path: "/film.jpg", genre_ids: [878], release_date: "2014-01-01", vote_average: 8 };
    const films = Array.from({ length: 20 }, (_, i) => ({ ...film, id: film.id + i, title: "Film " + i }));
    const movieQueries = [];
    let signedIn = true;
    let accountRequests = 0;
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const path = url.pathname;
      if (path === "/api/auth/sign-out") {
        signedIn = false;
        return route.fulfill({ json: { success: true } });
      }
      if (path === "/api/auth/list-accounts") {
        accountRequests++;
        return route.fulfill({ json: [] });
      }
      if (path === "/api/auth/get-session") {
        return route.fulfill({ contentType: "application/json", body: JSON.stringify(signedIn ? {
          user: { id: "1", name: "Test", email: "test@example.com" }, session: { id: "s" },
        } : null) });
      }
      if (path.startsWith("/api/catalog/")) {
        if (url.searchParams.get("append_to_response") === "images") {
          return route.fulfill({ json: { genres: [{ name: "Adventure" }] } });
        }
        catalog.push(path);
        if (path.endsWith("/movie/popular") || path.endsWith("/movie/upcoming") || path.endsWith("/discover/movie")) {
          movieQueries.push(url);
          return route.fulfill({ json: { results: url.searchParams.get("with_original_language") === "ko" ? [] : films, total_pages: 25 } });
        }
        if (/\/movie\/1\d\d$/.test(path)) return route.fulfill({ json: film });
        if (path.endsWith("/trending/all/day")) {
          return route.fulfill({ json: { results: Array.from({ length: 10 }, (_, i) => ({ ...title, id: title.id + i })) } });
        }
        if (path.endsWith("/tv/13")) return route.fulfill({ json: { ...title, seasons: [{ id: 3, season_number: 3 }] } });
        if (path.endsWith("/season/3")) return route.fulfill({ json: { episodes: [{ id: 1, episode_number: 1, name: "Pilot" }] } });
        return route.fulfill({ json: { results: [title] } });
      }
      if (path.startsWith("/api/")) return route.fulfill({ status: 404 });
      return route.fulfill({ path: /^\/chunk-[\w-]+\.(js|css)$/.test(path) ? "dist" + path : "dist/index.html" });
    });
    await page.addInitScript((effectiveType) => {
      Object.defineProperty(navigator, "connection", { value: { effectiveType } });
      localStorage.setItem("video_progress", JSON.stringify({
        tv_13_s2_e5: { contentType: "tv", contentId: "13", season: 2, episode: 5, title: "Example", progress: 60, duration: 660 },
      }));
    }, width === 390 ? "3g" : "4g");
    await page.goto(origin);
    const firstPoster = page.locator(".poster-link").first();
    await page.locator(".ranked-film .poster-link").first().waitFor();
    assert.equal(await page.locator(".rank-number").first().textContent(), "1");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.equal(catalog.filter((path) => path.includes("trending")).length, 1);
    const resume = page.getByRole("link", { name: "Resume S2 E5" });
    await resume.waitFor();
    await page.locator(".opening-sequence").waitFor({ state: "detached" });
    await page.getByText("Adventure", { exact: true }).waitFor();
    const picks = page.locator(".picks .home-poster");
    assert.equal(await picks.count(), 3);
    assert(Math.abs((await picks.first().boundingBox()).y - (await picks.last().boundingBox()).y) < 1);
    assert.match(await picks.first().locator(".quick-play").getAttribute("href"), /^\/play\/movie\/\d+$/);
    assert.equal(await resume.getAttribute("href"), "/play/tv/13?s=2&e=5");
    assert.match(await page.locator(".resume-card").innerText(), /10 min left/);
    await page.locator(".resume-menu").click();
    await page.getByRole("menuitem", { name: "Remove from Continue watching" }).waitFor();
    await page.keyboard.press("Escape");
    const next = page.getByRole("button", { name: "Scroll Trending today right" });
    const previous = page.getByRole("button", { name: "Scroll Trending today left" });
    assert.equal(await page.locator(".range-count").textContent(), "01 / 10");
    assert(await previous.isDisabled());
    await next.click();
    await page.waitForFunction(() => !document.querySelector('[aria-label="Scroll Trending today left"]').disabled);
    await previous.click();
    await page.waitForFunction(() => document.querySelector('[aria-label="Scroll Trending today left"]').disabled);
    if (width === 390) {
      await page.locator(".ranked-film .card-more").first().click();
      const sheet = page.getByRole("dialog");
      assert.equal(await sheet.getByRole("link", { name: "Resume S2 E5" }).getAttribute("href"), "/play/tv/13?s=2&e=5");
      await page.keyboard.press("Escape");
      await sheet.waitFor({ state: "hidden" });
    }
    await firstPoster.hover();
    await page.waitForTimeout(width === 390 ? 650 : 300);
    assert(!catalog.some((path) => path.endsWith("/tv/13")));
    if (width !== 390) {
      await page.waitForFunction(() => performance.getEntriesByType("resource").some((entry) => entry.name.includes("/catalog/tv/13?append_to_response=credits")));
    }
    await firstPoster.click();
    await page.getByText("Pilot").first().waitFor();
    assert.equal(catalog.filter((path) => path.endsWith("/tv/13")).length, 1);
    await page.goBack();
    await page.locator(".search-trigger").click();
    await page.locator(".search-dialog input").fill("example");
    await page.locator(".search-item").first().waitFor();
    await page.getByText("See all results").click();
    await firstPoster.waitFor();
    assert.equal(catalog.filter((path) => path.includes("search")).length, 1);
    await page.goto(origin);
    await page.locator(".ranked-film .poster-link").first().waitFor();
    assert.equal(catalog.filter((path) => path.includes("trending")).length, 1);
    const keys = await page.evaluate(async () => {
      const db = await new Promise((resolve) => {
        const request = indexedDB.open("goodfilms-catalog");
        request.onsuccess = () => resolve(request.result);
      });
      return new Promise((resolve) => {
        const request = db.transaction("responses").objectStore("responses").getAllKeys();
        request.onsuccess = () => resolve(request.result);
      });
    });
    assert(keys.length > 0 && keys.every((key) => key.includes("/api/catalog/") && !key.includes("search")));
    await page.getByRole("button", { name: "Mind games" }).click();
    assert.equal(await page.getByRole("link", { name: "Memento" }).getAttribute("href"), "/title/movie/77");
    assert.equal(await page.locator("footer").count(), 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('.app-header[data-split="false"]').waitFor();
    const joinedBrand = await page.locator(".header-brand").boundingBox();
    const joined = await page.locator(".header-cluster").boundingBox();
    assert(Math.abs(joined.x - joinedBrand.x - joinedBrand.width) < 3);
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.locator('.app-header[data-split="true"]').waitFor();
    const splitBrand = await page.locator(".header-brand").boundingBox();
    const split = await page.locator(".header-cluster").boundingBox();
    assert(split.y < 20);
    assert(splitBrand.x < joinedBrand.x && split.x > joined.x);
    assert(split.x - splitBrand.x - splitBrand.width > (width === 1360 ? 200 : 30));
    if (width === 390) await page.getByRole("button", { name: "Open navigation" }).click();
    await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Movies", exact: true }).click();
    const popular = page.getByRole("region", { name: "Popular movies", exact: true });
    const posters = popular.locator(".poster-link");
    await posters.last().waitFor();
    assert.equal(await posters.count(), 20);
    assert.equal(await page.locator(".movies nav").count(), 0);
    assert.equal(await page.locator("footer").count(), 0);
    assert.equal(await page.locator(".app-header .desktop-nav [aria-current]").textContent(), "Movies");
    await page.getByRole("button", { name: "Filter movies" }).click();
    await page.getByRole("combobox", { name: "Genre" }).selectOption("878");
    await page.getByRole("combobox", { name: "Original language" }).selectOption("ko");
    await page.getByRole("button", { name: "Show movies" }).click();
    await page.getByText("No titles are available", { exact: false }).first().waitFor();
    assert(movieQueries.some(url => url.searchParams.get("with_genres") === "878" && url.searchParams.get("with_original_language") === "ko"));
    await page.getByRole("button", { name: "Clear filters" }).click();
    await posters.last().waitFor();
    await popular.getByRole("button", { name: "Scroll Popular movies right" }).click();
    const track = popular.locator(".shelf-track");
    await page.waitForFunction(() => document.querySelector(".movies .shelf-track").scrollLeft > 10);
    const offset = await track.evaluate(el => el.scrollLeft);
    const upcoming = page.getByRole("region", { name: "Upcoming", exact: true });
    await upcoming.scrollIntoViewIfNeeded();
    await upcoming.locator(".poster-link").first().waitFor();
    assert.equal(await upcoming.locator(".quick-play").count(), 0);
    assert(!movieQueries.some(url => url.searchParams.has("page")));
    const y = await page.evaluate(() => scrollY);
    await upcoming.locator(".poster-title").first().click();
    await page.locator(".detail-hero").waitFor();
    await page.goBack();
    await posters.last().waitFor();
    await page.waitForFunction(expected => Math.abs(scrollY - expected) < 3, y);
    assert(Math.abs(await track.evaluate(el => el.scrollLeft) - offset) < 3);
    if (width === 390) await page.getByRole("button", { name: "Open navigation" }).click();
    await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Home", exact: true }).click();
    await page.locator(".spotlight").waitFor();
    await page.locator(".search-trigger").click();
    await page.getByRole("button", { name: "example", exact: true }).click();
    await page.locator(".search-item").first().waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".profile-trigger").click();
    await page.getByText("Connect Google", { exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelector(".account-dropdown-item:nth-child(2)")?.getAttribute("aria-disabled") !== "true");
    await page.keyboard.press("Escape");
    await page.locator(".profile-trigger").click();
    await page.getByText("Sign out", { exact: true }).click();
    await page.locator("#username").waitFor();
    assert.equal(accountRequests, 1);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`Browser checks passed at ${width}px`);
  }
} finally {
  await browser.close();
}
