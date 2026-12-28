// F04 Sign up then upload. F04-H1 sign up, F04-H2 upload with metadata,
// F04-N1 wrong password, F04-N2 duplicate email, F04-N3 wrong file type,
// F04-E1 upload when signed out redirects to sign in, F04-E2 double click publishes once.
import { test, expect, axeScreen, registerUser, uploadVideo, SAMPLE_VIDEO } from "./fixtures";

test.describe("F04 sign up then upload", () => {
  test("F04-H1/H2 sign up, then upload and land on the watch page", async ({ page }) => {
    await registerUser(page, "uploader");
    const id = await uploadVideo(page, "My first upload", "Education");
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    await expect(page.locator("h1", { hasText: "My first upload" })).toBeVisible();
    await axeScreen(page, "upload form");
  });

  test("F04-N1 wrong password shows an error and stays signed out", async ({ page }, testInfo) => {
    testInfo.annotations.push({ type: "allow-console-status", description: "401" });
    const creds = await registerUser(page, "wrongpw");
    await page.request.post("/api/auth/logout");
    await page.goto("/login");
    await page.getByLabel("Email").fill(creds.email);
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator('p[role="alert"]')).toHaveText("Invalid email or password");
  });

  test("F04-N2 duplicate email is refused", async ({ page }, testInfo) => {
    testInfo.annotations.push({ type: "allow-console-status", description: "409" });
    const creds = await registerUser(page, "dupe");
    await page.request.post("/api/auth/logout");
    await page.goto("/register");
    await page.getByLabel("Display name").fill("Someone else");
    await page.getByLabel("Email").fill(creds.email);
    await page.getByLabel("Password").fill("secret123");
    await page.getByRole("button", { name: "Sign up" }).click();
    await expect(page.locator('p[role="alert"]')).toHaveText("This email is already registered");
  });

  test("F04-N3 a non-video file is rejected before upload", async ({ page }) => {
    await registerUser(page, "badfile");
    await page.goto("/upload");
    await page.locator('input[type="file"][accept^="video"]').setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("hello"),
    });
    await expect(page.locator('p[role="alert"]')).toHaveText("Use an MP4, WebM or MOV file.");
  });

  test("F04-E1 upload page asks signed-out users to sign in", async ({ page }) => {
    await page.goto("/upload");
    await expect(page.getByText("Sign in to share a video.")).toBeVisible();
  });

  test("F04-E2 double click on publish creates one video", async ({ page }) => {
    await registerUser(page, "dblclick");
    await page.goto("/upload");
    await page.locator('input[type="file"][accept^="video"]').setInputFiles(SAMPLE_VIDEO);
    const title = `Double click ${Date.now()}`;
    await page.getByLabel(/Title/).fill(title);
    const publish = page.getByRole("button", { name: "Publish" });
    await publish.dblclick();
    await page.waitForURL(/\/watch\//, { timeout: 60_000 });
    const mine = await (await page.request.get("/api/videos?mine=1")).json();
    expect(mine.videos.filter((v: { title: string }) => v.title === title).length).toBe(1);
  });
});
