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
        catalog.push(path);
        if (path.endsWith("/tv/13")) return route.fulfill({ json: { ...title, seasons: [{ id: 3, season_number: 3 }] } });
        if (path.endsWith("/season/3")) return route.fulfill({ json: { episodes: [{ id: 1, episode_number: 1, name: "Pilot" }] } });
        return route.fulfill({ json: { results: [title] } });
      }
      if (path.startsWith("/api/")) return route.fulfill({ status: 404 });
      return route.fulfill({ path: /^\/chunk-[\w-]+\.(js|css)$/.test(path) ? "dist" + path : "dist/index.html" });
    });
    await page.addInitScript((effectiveType) => {
      Object.defineProperty(navigator, "connection", { value: { effectiveType } });
    }, width === 390 ? "3g" : "4g");
    await page.goto(origin);
    const firstPoster = page.locator(".poster-link").first();
    await firstPoster.waitFor();
    assert.equal(catalog.filter((path) => path.includes("trending")).length, 1);
    await firstPoster.hover();
    await page.waitForTimeout(width === 390 ? 650 : 300);
    assert(!catalog.some((path) => path.endsWith("/tv/13")));
    if (width !== 390) {
      await page.waitForFunction(() => performance.getEntriesByType("resource").some((entry) => entry.name.includes("/catalog/tv/13?")));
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
    await firstPoster.waitFor();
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
