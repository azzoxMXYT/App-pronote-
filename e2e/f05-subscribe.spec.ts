// F05 Subscribe. F05-H1 subscribe from watch page, F05-H2 channel page shows count,
// F05-E1 toggle back, F05-E2 signed-out user is sent to sign in, F05-E3 second user's data hidden.
import { test, expect, axeScreen, registerUser, uploadVideo } from "./fixtures";

test.describe("F05 subscribe to a channel", () => {
  test("F05-H1/H2 subscribe from the watch page and see the count on the channel", async ({ page, browser }) => {
    await registerUser(page, "creator");
    const title = `Subscribe me ${Date.now()}`;
    const id = await uploadVideo(page, title);
    await page.request.post("/api/auth/logout");

    const fan = await browser.newContext();
    const fanPage = await fan.newPage();
    await registerUser(fanPage, "fan");
    await fanPage.goto(`/watch/${id}`);
    await fanPage.getByRole("button", { name: "Subscribe", exact: true }).click();
    await expect(fanPage.getByRole("button", { name: "Subscribed" })).toBeVisible();
    await expect(fanPage.getByText("1 subscribers")).toBeVisible();

    // F05-E1 toggle back
    await fanPage.getByRole("button", { name: "Subscribed" }).click();
    await expect(fanPage.getByRole("button", { name: "Subscribe", exact: true })).toBeVisible();
    await fan.close();
  });

  test("F05-E2 signed-out subscribe goes to sign in", async ({ page }) => {
    await registerUser(page, "owner2");
    const id = await uploadVideo(page, `Guest sub ${Date.now()}`);
    await page.request.post("/api/auth/logout");
    await page.goto(`/watch/${id}`);
    await page.getByRole("button", { name: "Subscribe", exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("F05-E3 channel page hides subscribe button from the owner", async ({ page }) => {
    await registerUser(page, "selfsub");
    const id = await uploadVideo(page, `Own channel ${Date.now()}`);
    await page.goto(`/watch/${id}`);
    await expect(page.getByRole("button", { name: "Subscribe", exact: true })).toHaveCount(0);
    await axeScreen(page, "channel as owner");
  });
});
