// F03 Search. F03-H1 query returns matches, F03-E1 empty query, F03-E2 no results,
// F03-E3 emoji and accents do not crash, F03-E4 injection-like text is treated as text.
import { test, expect, axeScreen, registerUser, uploadVideo } from "./fixtures";

test.describe("F03 search", () => {
  test("F03-H1 search from the header finds a video by title", async ({ page }) => {
    await registerUser(page, "searcher");
    const title = `Zebra cooking ${Date.now()}`;
    await uploadVideo(page, title, "Food");
    await page.goto("/");
    await page.getByPlaceholder("Search").fill("Zebra cooking");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/\/search\?q=Zebra%20cooking/);
    await expect(page.getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();
    await axeScreen(page, "search results");
  });

  test("F03-E1 empty query does not navigate", async ({ page }) => {
    await page.goto("/");
    await page.getByPlaceholder("Search").fill("   ");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL("/");
  });

  test("F03-E2 no results says so", async ({ page }) => {
    await page.goto("/search?q=zzqqxxnomatch");
    await expect(page.getByText("0 results")).toBeVisible();
  });

  test("F03-E3 accents and emoji are handled", async ({ page }) => {
    await page.goto("/search?q=" + encodeURIComponent("café 🎬"));
    await expect(page.getByText(/results for/)).toBeVisible();
  });

  test("F03-E4 SQL-looking input is treated as text", async ({ page }) => {
    const res = await page.request.get("/api/search?q=" + encodeURIComponent("' OR 1=1 --"));
    expect(res.status()).toBe(200);
    expect((await res.json()).videos.length).toBe(0);
  });
});
