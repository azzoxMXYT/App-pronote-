// F07 Delete my video. F07-H1 delete from manage list, F07-E1 cancel keeps the video,
// F07-S1 another user cannot delete (API returns 403), F07-E2 manage page needs sign in.
import { test, expect, axeScreen, registerUser, uploadVideo } from "./fixtures";

test.describe("F07 delete my video", () => {
  test("F07-H1 owner deletes a video from manage and it disappears", async ({ page }) => {
    await registerUser(page, "deleter");
    const title = `Delete me ${Date.now()}`;
    await uploadVideo(page, title);
    await page.goto("/manage");
    page.once("dialog", (d) => d.accept());
    const row = page.getByRole("listitem").filter({ hasText: title });
    await row.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(0);
    await axeScreen(page, "manage page");
  });

  test("F07-E1 cancelling the confirm keeps the video", async ({ page }) => {
    await registerUser(page, "canceller");
    const title = `Keep me ${Date.now()}`;
    await uploadVideo(page, title);
    await page.goto("/manage");
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();
  });

  test("F07-S1 another user cannot delete the video", async ({ page, browser }) => {
    await registerUser(page, "ownerdel");
    const id = await uploadVideo(page, `Not yours ${Date.now()}`);
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await registerUser(otherPage, "intruder");
    const res = await otherPage.request.delete(`/api/videos/${id}`);
    expect(res.status()).toBe(403);
    expect((await page.request.get(`/api/videos/${id}`)).status()).toBe(200);
    await other.close();
  });

  test("F07-E2 manage page asks signed-out users to sign in", async ({ page }) => {
    await page.goto("/manage");
    await expect(page.getByText("Sign in to manage your videos.")).toBeVisible();
  });
});
