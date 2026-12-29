// F01 Watch a video. Cases: F01-H1 open from feed, F01-H2 player and metadata,
// F01-E1 unknown id shows a friendly page, F01-E2 views counter increases.
import { test, expect, axeScreen, registerUser, uploadVideo } from "./fixtures";

test.describe("F01 watch a video", () => {
  test("F01-H1/H2 open a card from the feed, see player, title, channel, views", async ({ page }) => {
    await registerUser(page, "watcher");
    const id = await uploadVideo(page, "Watch me please");
    await page.goto("/");
    await page.getByRole("link", { name: /Watch me please/ }).first().click();
    await expect(page).toHaveURL(new RegExp(`/watch/${id}`));
    await expect(page.locator("h1", { hasText: "Watch me please" })).toBeVisible();
    const video = page.locator("video");
    await expect(video).toHaveAttribute("src", `/api/videos/${id}/stream`);
    await expect(page.getByText(/views/).first()).toBeVisible();
    await axeScreen(page, "watch page");
  });

  test("F01-E1 unknown video shows an unavailable message, not a crash", async ({ page }, testInfo) => {
    testInfo.annotations.push({ type: "allow-console-status", description: "404" });
    await page.goto("/watch/does-not-exist");
    await expect(page.locator("h1", { hasText: "isn’t here anymore" })).toBeVisible();
  });

  test("F01-E2 the view counter goes up on each visit", async ({ page }) => {
    await registerUser(page, "viewer");
    const id = await uploadVideo(page, "Count my views");
    const before = await (await page.request.get(`/api/videos/${id}`)).json();
    await page.goto(`/watch/${id}`);
    await expect(page.locator("h1", { hasText: "Count my views" })).toBeVisible();
    const after = await (await page.request.get(`/api/videos/${id}`)).json();
    expect(after.video.views).toBeGreaterThan(before.video.views);
  });

  test("F01-E3 the stream supports range requests so seeking works", async ({ page }) => {
    await registerUser(page, "seeker");
    const id = await uploadVideo(page, "Seek test");
    const res = await page.request.get(`/api/videos/${id}/stream`, { headers: { Range: "bytes=100-199" } });
    expect(res.status()).toBe(206);
    expect(res.headers()["content-range"]).toMatch(/^bytes 100-199\//);
  });
});
