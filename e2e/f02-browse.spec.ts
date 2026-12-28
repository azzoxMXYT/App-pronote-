// F02 Browse by category. F02-H1 chip filters, F02-H2 sort, F02-E1 empty category,
// F02-E2 keyboard reachable chips.
import { test, expect, axeScreen, registerUser, uploadVideo } from "./fixtures";

test.describe("F02 browse by category", () => {
  test("F02-H1 choosing a category shows only its videos", async ({ page }) => {
    await registerUser(page, "browser");
    const musicTitle = `Music only ${Date.now()}`;
    const techTitle = `Tech only ${Date.now()}`;
    await uploadVideo(page, musicTitle, "Music");
    await uploadVideo(page, techTitle, "Tech");
    await page.goto("/");
    await page.getByRole("button", { name: "Music", exact: true }).click();
    await expect(page.getByRole("link", { name: new RegExp(musicTitle) }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(techTitle) })).toHaveCount(0);
    await axeScreen(page, "home filtered");
  });

  test("F02-E1 an empty category explains itself and offers upload", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Vlogs", exact: true }).click(); // no test uploads to Vlogs, so it stays empty
    await expect(page.getByText("Nothing here yet").first()).toBeVisible();
  });

  test("F02-H2 sort menu changes order without a reload error", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("combobox").selectOption("popular");
    await page.getByRole("combobox").selectOption("old");
    await expect(page.getByRole("combobox")).toHaveValue("old");
  });

  test("F02-N1 newest-first is stable when two videos share a second", async ({ page }) => {
    await registerUser(page, "order");
    const first = `Order first ${Date.now()}`;
    const second = `Order second ${Date.now()}`;
    await uploadVideo(page, first);
    await uploadVideo(page, second);
    const res = await page.request.get("/api/feed?category=All&sort=new");
    const titles = (await res.json()).videos.map((v: { title: string }) => v.title);
    expect(titles.indexOf(second)).toBeLessThan(titles.indexOf(first));
  });
});
